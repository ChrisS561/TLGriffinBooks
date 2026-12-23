const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const { rateLimit } = require('express-rate-limit');
const { createConfirmation, readConfirmation } = require('./lib/confirmToken');
const { confirmEmail, newsletterEmail, welcomeEmail } = require('./lib/emails');
const { createToken, isValidToken } = require('./lib/unsubscribeToken');

const EMAIL_PATTERN = /^[^\s@<>"',;]+@[^\s@<>"',;.]+(\.[^\s@<>"',;.]+)+$/;
const isEmail = (value) => value.length <= 254 && EMAIL_PATTERN.test(value);
// Resend replaces this with a personal link for each reader.
const BROADCAST_UNSUBSCRIBE_URL = '{{{RESEND_UNSUBSCRIBE_URL}}}';

const ALLOWED_ORIGINS = [
	/^https:\/\/(www\.)?tlgriffinbooks\.com$/,
	/^https:\/\/([a-z0-9-]+--)?tlgriffinbooks\.netlify\.app$/, // live site and Netlify previews
	/^http:\/\/localhost:3000$/,
];

const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');
/** The one form an address is saved and compared in, so capitals and spaces never make a second entry. */
const cleanEmail = (value) => cleanText(value).toLowerCase();
const isHttpsUrl = (value) => URL.canParse(value) && new URL(value).protocol === 'https:';

/**
 * Builds the API. Everything it talks to is passed in, so tests can run
 * without Firebase or Resend.
 *
 * @param {object} deps
 * @param {object} deps.db Firestore instance.
 * @param {(idToken: string) => Promise<{uid: string}>} deps.verifyIdToken
 * @param {object} deps.mailer See lib/mailer.js.
 * @param {(visitor: object) => Promise<boolean>} deps.isLikelyPerson See lib/captcha.js.
 * @param {() => object} deps.getConfig Read per request: secrets do not exist at load time.
 */
function createApp({ db, verifyIdToken, mailer, isLikelyPerson, getConfig }) {
	const app = express();
	const users = db.collection('users');

	app.set('trust proxy', 1);
	app.disable('x-powered-by');
	app.use((req, res, next) => {
		res.set('X-Content-Type-Options', 'nosniff');
		next();
	});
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
	const testLimit = rateLimit({ ...limitOptions, limit: 10 });
	// For all visitors together, so bots using many addresses can't use up the day's 100 emails at once.
	const confirmationLimit = rateLimit({
		...limitOptions,
		windowMs: 60 * 60 * 1000,
		limit: 20,
		keyGenerator: () => 'everyone',
		message: { success: false, error: 'Too many people are signing up right now. Please try again in an hour.' },
	});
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
		req.user = user;
		return next();
	};

	const send = (to, subscriberId, buildEmail) => {
		const config = getConfig();
		const query = new URLSearchParams({
			id: subscriberId,
			token: createToken(subscriberId, config.unsubscribeSecret),
		});
		return mailer.sendEmail({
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

	/**
	 * Every entry for an address. It reads the whole list, because entries from the old site may
	 * have capitals or spaces that a database search would miss.
	 */
	const findSubscribers = async (email) => {
		const { docs } = await users.get();
		return docs.filter((doc) => cleanEmail(doc.data().email) === email);
	};

	/** Saves a subscriber and sends the welcome email. Does nothing for someone already on the list. */
	const addSubscriber = async ({ firstname, lastname, email }) => {
		try {
			await mailer.resubscribe(email);
		} catch (error) {
			console.error('Could not update the contact in Resend:', error.message);
		}

		if ((await findSubscribers(email)).length > 0) return;

		// The address decides the record's name, so two signups at the same moment can't both be saved.
		const subscriberId = crypto.createHash('sha256').update(email).digest('hex');
		try {
			await users.doc(subscriberId).create({ firstname, lastname, email });
		} catch (error) {
			if (error.code === 6) return; // double click: already created
			throw error;
		}

		try {
			await send(email, subscriberId, (unsubscribeUrl) =>
				welcomeEmail({ firstname, imageUrl: getConfig().defaultImageUrl, unsubscribeUrl })
			);
		} catch (error) {
			console.error('Subscribed, but the welcome email failed:', error.message);
		}
	};

	const sendConfirmation = (signup) => {
		const { siteUrl, fromEmail, defaultImageUrl, unsubscribeSecret } = getConfig();
		const query = new URLSearchParams(createConfirmation(signup, unsubscribeSecret));
		return mailer.sendEmail({
			to: signup.email,
			from: fromEmail,
			...confirmEmail({ imageUrl: defaultImageUrl, confirmUrl: `${siteUrl}/confirm?${query}` }),
		});
	};

	/**
	 * Signs someone up. When the captcha isn't sure it's a person, they get an email with a link
	 * to confirm instead. So nobody is locked out, and bots can't fill the list.
	 */
	app.post('/api/subscribe', publicLimit, async (req, res, next) => {
		const firstname = cleanText(req.body?.firstname);
		const lastname = cleanText(req.body?.lastname);
		const email = cleanEmail(req.body?.email);

		if (!firstname || !lastname) {
			return res.status(400).json({ success: false, error: 'Please enter your first and last name.' });
		}
		if (firstname.length > 100 || lastname.length > 100) {
			return res.status(400).json({ success: false, error: 'Please use 100 characters or fewer for each name.' });
		}
		if (!isEmail(email)) {
			return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
		}

		req.signup = { firstname, lastname, email };
		const isPerson = await isLikelyPerson({
			token: cleanText(req.body.captchaToken),
			ip: req.ip,
			userAgent: req.get('user-agent') || '',
		});
		if (!isPerson) return next();

		try {
			await addSubscriber(req.signup);
			// Same answer for people already on the list, so the form can't be used to find out who subscribes.
			return res.json({ success: true });
		} catch (error) {
			console.error('Subscribe failed:', error.message);
			return res.status(500).json({ success: false, error: 'Something went wrong. Please try again later.' });
		}
	}, confirmationLimit, async (req, res) => {
		try {
			await sendConfirmation(req.signup);
			return res.json({ success: true, confirm: true });
		} catch (error) {
			console.error('The confirmation email failed:', error.message);
			return res.status(502).json({ success: false, error: 'The confirmation email could not be sent. Please try again later.' });
		}
	});

	/** Finishes a signup from the link in the confirmation email. */
	app.post('/api/confirm', publicLimit, async (req, res) => {
		const signup = readConfirmation(
			{ data: cleanText(req.body?.data), token: cleanText(req.body?.token) },
			getConfig().unsubscribeSecret
		);
		if (!signup) {
			return res.status(400).json({
				success: false,
				error: 'This link is not valid or is more than a week old. Please sign up again.',
			});
		}
		try {
			await addSubscriber(signup);
			return res.json({ success: true });
		} catch (error) {
			console.error('Confirm failed:', error.message);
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
		const email = cleanEmail(req.body?.email);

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
				matches = await findSubscribers(cleanEmail(subscriber.data().email));
			} else {
				if (!isEmail(email)) {
					return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
				}
				matches = await findSubscribers(email);
			}
			const emails = new Set(matches.map((doc) => cleanEmail(doc.data().email)));
			await Promise.all(matches.map((doc) => doc.ref.delete()));
			try {
				await Promise.all([...emails].map((address) => mailer.removeContact(address)));
			} catch (error) {
				// Already off our list, so the next newsletter's sync removes them before sending.
				console.error('Could not remove the contact from Resend:', error.message);
			}
			return res.json({ success: true });
		} catch (error) {
			console.error('Unsubscribe failed:', error.message);
			return res.status(500).json({ success: false, error: 'Something went wrong. Please try again later.' });
		}
	});

	/** Checks the dashboard's newsletter form and puts the clean values on req.newsletter. */
	const readNewsletter = (req, res, next) => {
		const name = cleanText(req.body?.name);
		const subject = cleanText(req.body?.subject).replace(/\s+/g, ' ');
		const message = cleanText(req.body?.message);
		const image = cleanText(req.body?.image);
		const refuse = (error) => res.status(400).json({ success: false, error });

		if (!name || !subject || !message) return refuse('Greeting, subject and message are required.');
		if (name.length > 100) return refuse('The greeting must be 100 characters or fewer.');
		if (subject.length > 200) return refuse('The subject must be 200 characters or fewer.');
		if (message.length > 50000) return refuse('The message must be 50,000 characters or fewer.');
		if (image && !isHttpsUrl(image)) return refuse('The image must be a link starting with https://');

		req.newsletter = { name, subject, message, imageUrl: image || getConfig().defaultImageUrl };
		return next();
	};

	/**
	 * Sends the newsletter to one address, to check it first: `to`, or the signed-in admin's own.
	 * The address is not saved anywhere.
	 */
	app.post('/api/newsletter/test', testLimit, requireAdmin, readNewsletter, async (req, res) => {
		const to = cleanText(req.body.to === undefined ? req.user.email : req.body.to);
		if (!isEmail(to)) {
			return res.status(400).json({ success: false, error: 'Please enter one full email address for the test.' });
		}
		try {
			const { siteUrl, fromEmail } = getConfig();
			const email = newsletterEmail({ ...req.newsletter, unsubscribeUrl: `${siteUrl}/unsubscribe` });
			await mailer.sendEmail({ to, from: fromEmail, ...email, subject: `[Test] ${email.subject}` });
			return res.json({ success: true, to });
		} catch (error) {
			console.error('Test newsletter failed:', error.message);
			return res.status(502).json({ success: false, error: 'The test was not sent. Please try again later.' });
		}
	});

	/** Sends a newsletter to every subscriber. Admin only. */
	app.post('/api/newsletter', adminLimit, requireAdmin, readNewsletter, async (req, res) => {
		let list;
		try {
			const snapshot = await users.get();
			const subscribers = new Map(); // one email per address, even if signed up twice
			snapshot.docs.forEach((doc) => {
				const email = cleanEmail(doc.data().email);
				if (isEmail(email)) subscribers.set(email, [...(subscribers.get(email) || []), doc]);
			});
			if (subscribers.size === 0) {
				return res.status(502).json({ success: false, sent: 0, failed: 0, error: 'There are no subscribers yet.' });
			}

			list = await mailer.syncContacts([...subscribers.keys()]);
			// These people used the unsubscribe link in an earlier newsletter.
			await Promise.all(
				list.unsubscribed.flatMap((email) => subscribers.get(email) || []).map((doc) => doc.ref.delete())
			);
		} catch (error) {
			console.error('Newsletter not sent, preparing the list failed:', error.message);
			return res.status(502).json({
				success: false,
				error: 'The newsletter was not sent, because the subscriber list could not be prepared in Resend. It is safe to try again.',
			});
		}

		const failed = list.skipped.length;
		if (failed) console.error(`Resend did not accept ${failed} subscriber addresses.`);
		if (list.ready === 0) {
			const error = failed
				? 'The newsletter was not sent. Resend did not accept any of the addresses.'
				: 'There are no subscribers yet.';
			return res.status(502).json({ success: false, sent: 0, failed, error });
		}

		try {
			await mailer.sendBroadcast({
				segmentId: list.segmentId,
				from: getConfig().fromEmail,
				...newsletterEmail({
					...req.newsletter,
					unsubscribeUrl: BROADCAST_UNSUBSCRIBE_URL,
				}),
			});
			return res.json({ success: true, sent: list.ready, failed });
		} catch (error) {
			console.error('Newsletter failed:', error.message);
			const refused = error.statusCode >= 400 && error.statusCode < 500;
			return res.status(502).json({
				success: false,
				error: refused
					? 'Resend refused the newsletter, so nobody was emailed. Check your Resend account.'
					: 'Resend did not confirm the newsletter. Check Broadcasts in Resend before trying again, so nobody gets it twice.',
			});
		}
	});

	app.use((req, res) => res.status(404).json({ success: false, error: 'Not found.' }));

	// Without this, Express answers a broken request with an HTML page the site can't read.
	// Express recognizes error handlers by their four parameters.
	app.use((error, req, res, next) => {
		if (error.type === 'entity.too.large') {
			return res.status(413).json({ success: false, error: 'That is too long to send. Please shorten it.' });
		}
		if (error.status >= 400 && error.status < 500) {
			return res.status(error.status).json({ success: false, error: 'That request could not be read.' });
		}
		console.error('Unexpected error:', error.message);
		return res.status(500).json({ success: false, error: 'Something went wrong. Please try again later.' });
	});

	return app;
}

module.exports = { createApp };
