const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const { newsletterEmail, welcomeEmail } = require('./lib/emails');
const { createToken, isValidToken } = require('./lib/unsubscribeToken');

const EMAIL_PATTERN = /^[^\s@<>"',;]+@[^\s@<>"',;.]+(\.[^\s@<>"',;.]+)+$/;
const isEmail = (value) => value.length <= 254 && EMAIL_PATTERN.test(value);
const SEND_BATCH_SIZE = 25;

const ALLOWED_ORIGINS = [
	/^https:\/\/(www\.)?tlgriffinbooks\.com$/,
	/^https:\/\/([a-z0-9-]+--)?tlgriffinbooks\.netlify\.app$/, // live site and Netlify previews
	/^http:\/\/localhost:3000$/,
];

const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');
const isHttpsUrl = (value) => URL.canParse(value) && new URL(value).protocol === 'https:';

/**
 * Builds the API. Everything it talks to is passed in, so tests can run
 * without Firebase or SendGrid.
 *
 * @param {object} deps
 * @param {object} deps.db Firestore instance.
 * @param {(idToken: string) => Promise<{uid: string}>} deps.verifyIdToken
 * @param {(message: object) => Promise<unknown>} deps.sendEmail
 * @param {() => object} deps.getConfig Read per request: secrets do not exist at load time.
 */
function createApp({ db, verifyIdToken, sendEmail, getConfig }) {
	const app = express();
	const users = db.collection('users');

	app.set('trust proxy', 1);
	app.use(cors({ origin: ALLOWED_ORIGINS, methods: ['GET', 'POST'] }));
	app.use(express.json({ limit: '200kb' }));
	app.use(express.urlencoded({ extended: false, limit: '10kb' }));

	const limitOptions = {
		windowMs: 15 * 60 * 1000,
		standardHeaders: true,
		legacyHeaders: false,
		message: { success: false, error: 'Too many attempts. Please try again later.' },
	};
	const adminLimit = rateLimit({ ...limitOptions, limit: 30 });
	const publicLimit = rateLimit({
		...limitOptions,
		limit: 10,
		// Mail apps send one-click unsubscribes for many people from the same address.
		// Those requests carry a signature, so they need no limit.
		skip: (req) => req.path === '/api/unsubscribe' && Boolean(req.query.token),
	});

	const requireAdmin = async (req, res, next) => {
		const [, idToken] = (req.get('authorization') || '').match(/^Bearer (.+)$/) || [];
		if (!idToken) {
			return res.status(401).json({ success: false, error: 'Please sign in again.' });
		}
		let user;
		try {
			user = await verifyIdToken(idToken);
		} catch {
			return res.status(401).json({ success: false, error: 'Please sign in again.' });
		}
		if (user.uid !== getConfig().adminUid) {
			return res.status(403).json({ success: false, error: 'This account cannot send newsletters.' });
		}
		return next();
	};

	const send = (to, subscriberId, buildEmail) => {
		const config = getConfig();
		const query = new URLSearchParams({
			id: subscriberId,
			token: createToken(subscriberId, config.unsubscribeSecret),
		});
		return sendEmail({
			to,
			from: config.fromEmail,
			...buildEmail(`${config.siteUrl}/unsubscribe?${query}`),
			// Lets Gmail, Yahoo and others show their own unsubscribe button.
			headers: {
				'List-Unsubscribe': `<${config.apiUrl}/api/unsubscribe?${query}>`,
				'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
			},
		});
	};

	/** Adds a subscriber and sends the welcome email. */
	app.post('/api/subscribe', publicLimit, async (req, res) => {
		const firstname = cleanText(req.body?.firstname);
		const lastname = cleanText(req.body?.lastname);
		const email = cleanText(req.body?.email).toLowerCase();

		if (!firstname || !lastname || firstname.length > 100 || lastname.length > 100) {
			return res.status(400).json({ success: false, error: 'Please enter your first and last name.' });
		}
		if (!isEmail(email)) {
			return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
		}

		try {
			const existing = await users.where('email', '==', email).limit(1).get();
			// Same answer either way, so the form can't be used to find out who subscribes.
			if (!existing.empty) return res.json({ success: true });

			const subscriberId = crypto.createHash('sha256').update(email).digest('hex');
			try {
				await users.doc(subscriberId).create({ firstname, lastname, email });
			} catch (error) {
				if (error.code === 6) return res.json({ success: true }); // double click: already created
				throw error;
			}

			try {
				await send(email, subscriberId, (unsubscribeUrl) =>
					welcomeEmail({ firstname, imageUrl: getConfig().defaultImageUrl, unsubscribeUrl })
				);
			} catch (error) {
				console.error('Subscribed, but the welcome email failed:', error.message);
			}
			return res.json({ success: true });
		} catch (error) {
			console.error('Subscribe failed:', error.message);
			return res.status(500).json({ success: false, error: 'Something went wrong. Please try again later.' });
		}
	});

	/**
	 * Unsubscribes by signed link (id + token), or by typed email address.
	 * The typed form has to stay: newsletters already sent link to it.
	 */
	app.post('/api/unsubscribe', publicLimit, async (req, res) => {
		const id = cleanText(req.query.id || req.body?.id);
		const token = cleanText(req.query.token || req.body?.token);
		const email = cleanText(req.body?.email).toLowerCase();

		try {
			let matches;
			if (id || token) {
				if (!id || id.includes('/') || !isValidToken(id, token, getConfig().unsubscribeSecret)) {
					return res.status(400).json({
						success: false,
						error: 'This unsubscribe link is not valid. Please enter your email instead.',
					});
				}
				const subscriber = await users.doc(id).get();
				if (!subscriber.exists) return res.json({ success: true });
				// Remove any duplicate signups for the same address too.
				matches = await users.where('email', '==', subscriber.data().email).get();
			} else {
				if (!isEmail(email)) {
					return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
				}
				matches = await users.where('email', '==', email).get();
			}
			await Promise.all(matches.docs.map((doc) => doc.ref.delete()));
			return res.json({ success: true });
		} catch (error) {
			console.error('Unsubscribe failed:', error.message);
			return res.status(500).json({ success: false, error: 'Something went wrong. Please try again later.' });
		}
	});

	/** Sends a newsletter to every subscriber. Admin only. */
	app.post('/api/newsletter', adminLimit, requireAdmin, async (req, res) => {
		const name = cleanText(req.body?.name);
		const subject = cleanText(req.body?.subject);
		const message = cleanText(req.body?.message);
		const image = cleanText(req.body?.image);

		if (!name || !subject || !message) {
			return res.status(400).json({ success: false, error: 'Name, subject and message are required.' });
		}
		if (image && !isHttpsUrl(image)) {
			return res.status(400).json({ success: false, error: 'The image must be a link starting with https://' });
		}

		try {
			const imageUrl = image || getConfig().defaultImageUrl;
			const snapshot = await users.get();
			const recipients = new Map(); // one email per address, even if signed up twice
			snapshot.docs.forEach((doc) => {
				const email = cleanText(doc.data().email).toLowerCase();
				if (isEmail(email)) recipients.set(email, doc.id);
			});

			const queue = [...recipients];
			let sent = 0;
			let failed = 0;
			for (let i = 0; i < queue.length; i += SEND_BATCH_SIZE) {
				const results = await Promise.allSettled(
					queue.slice(i, i + SEND_BATCH_SIZE).map(([email, id]) =>
						send(email, id, (unsubscribeUrl) =>
							newsletterEmail({ name, subject, message, imageUrl, unsubscribeUrl })
						)
					)
				);
				results.forEach((result) => {
					if (result.status === 'fulfilled') {
						sent += 1;
					} else {
						failed += 1;
						console.error('Newsletter email failed:', result.reason?.message);
					}
				});
			}

			if (sent === 0) {
				const error = failed ? 'None of the emails could be sent. Check SendGrid.' : 'There are no subscribers yet.';
				return res.status(502).json({ success: false, sent, failed, error });
			}
			return res.json({ success: true, sent, failed });
		} catch (error) {
			console.error('Newsletter failed:', error.message);
			return res.status(500).json({ success: false, error: 'The newsletter could not be sent.' });
		}
	});

	return app;
}

module.exports = { createApp };
