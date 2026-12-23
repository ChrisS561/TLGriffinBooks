const SEGMENT_NAME = 'Newsletter subscribers';
const PAGE_SIZE = 100;
const PAUSE_MS = 120; // Resend allows 10 requests a second.
const RECHECK_MS = 2000;
const RECHECKS = 5;

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const key = (email) => String(email).trim().toLowerCase();

/** Resend's client reports failures in the result instead of throwing. */
function unwrap({ data, error }) {
	if (!error) return data;
	throw Object.assign(new Error(`${error.name}: ${error.message}`), {
		code: error.name,
		statusCode: error.statusCode,
	});
}

/**
 * Sends email through Resend.
 *
 * Welcome emails are ordinary emails, which the free plan limits to 100 a day.
 * Newsletters are Resend "broadcasts", which have no daily limit but only go to
 * contacts stored in Resend, so the subscriber list is copied there first.
 *
 * @param {() => object} getClient Read per call: the API key does not exist at load time.
 * @param {(ms: number) => Promise<void>} wait Replaced in tests.
 */
function createMailer(getClient, wait = sleep) {
	const listAll = async (fetchPage) => {
		const items = [];
		let after;
		for (;;) {
			const page = unwrap(await fetchPage({ limit: PAGE_SIZE, ...(after && { after }) }));
			items.push(...page.data);
			if (!page.has_more || page.data.length === 0) return items;
			after = page.data[page.data.length - 1].id;
			await wait(PAUSE_MS);
		}
	};

	const getSegmentId = async (client) => {
		const segments = await listAll((options) => client.segments.list(options));
		const existing = segments.find((segment) => segment.name === SEGMENT_NAME);
		return existing ? existing.id : unwrap(await client.segments.create({ name: SEGMENT_NAME })).id;
	};

	return {
		async sendEmail(message) {
			return unwrap(await getClient().emails.send(message));
		},

		/** Lets someone who unsubscribed through a newsletter sign up again. */
		async resubscribe(email) {
			const { error } = await getClient().contacts.update({ email, unsubscribed: false });
			if (error && error.name !== 'not_found') unwrap({ error });
		},

		async removeContact(email) {
			const { error } = await getClient().contacts.remove({ email });
			if (error && error.name !== 'not_found') unwrap({ error });
		},

		/**
		 * Makes Resend's list match ours. Nothing is emailed.
		 *
		 * @param {string[]} emails Everyone subscribed on the site.
		 * @returns {Promise<{segmentId: string, ready: number, skipped: string[], unsubscribed: string[]}>}
		 */
		async syncContacts(emails) {
			const client = getClient();
			const wanted = new Set(emails.map(key));
			const segmentId = await getSegmentId(client);
			const listContacts = () => listAll((options) => client.contacts.list({ ...options, segmentId }));

			const current = await listContacts();
			const known = new Set(current.map((contact) => key(contact.email)));

			for (const contact of current) {
				if (!wanted.has(key(contact.email))) {
					unwrap(await client.contacts.remove({ id: contact.id }));
					await wait(PAUSE_MS);
				}
			}

			const skipped = [];
			for (const email of wanted) {
				if (known.has(email)) continue;
				const result = await client.contacts.create({ email, segments: [{ id: segmentId }] });
				if (result.error?.name === 'validation_error') {
					skipped.push(email); // one bad address must not stop everyone else's newsletter
				} else {
					unwrap(result);
				}
				await wait(PAUSE_MS);
			}

			// New contacts can take a moment to appear. Sending early would miss them.
			const expected = wanted.size - skipped.length;
			for (let check = 0; ; check += 1) {
				const contacts = (await listContacts()).filter((contact) => wanted.has(key(contact.email)));
				if (contacts.length >= expected) {
					const unsubscribed = contacts.filter((contact) => contact.unsubscribed);
					return {
						segmentId,
						ready: contacts.length - unsubscribed.length,
						skipped,
						unsubscribed: unsubscribed.map((contact) => key(contact.email)),
					};
				}
				if (check === RECHECKS) {
					throw new Error(`Only ${contacts.length} of ${expected} contacts are ready in Resend.`);
				}
				await wait(RECHECK_MS);
			}
		},

		/** Sends one newsletter to everyone in the segment who has not unsubscribed. */
		async sendBroadcast({ segmentId, from, subject, html }) {
			return unwrap(
				await getClient().broadcasts.create({ segmentId, from, subject, html, name: subject, send: true })
			);
		},
	};
}

module.exports = { createMailer };
