const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../app');
const { createMailer } = require('../lib/mailer');
const { createToken } = require('../lib/unsubscribeToken');

const config = {
	adminUid: 'admin',
	apiUrl: 'https://api.test/api',
	defaultImageUrl: 'https://site.test/default.jpg',
	fromEmail: 'author@site.test',
	siteUrl: 'https://site.test',
	unsubscribeSecret: 'secret',
};

function fakeDb(records = {}) {
	const store = new Map(Object.entries(records));
	const snapshot = (id) => ({
		id,
		exists: store.has(id),
		data: () => store.get(id),
		ref: { delete: async () => store.delete(id) },
	});
	const result = (ids) => ({ empty: ids.length === 0, docs: ids.map(snapshot) });
	const find = (value) => [...store.keys()].filter((id) => store.get(id).email === value);
	return {
		store,
		collection: () => ({
			get: async () => result([...store.keys()]),
			where: (_field, _op, value) => ({
				get: async () => result(find(value)),
				limit: (n) => ({ get: async () => result(find(value).slice(0, n)) }),
			}),
			doc: (id) => ({
				get: async () => snapshot(id),
				create: async (data) => {
					if (store.has(id)) throw Object.assign(new Error('exists'), { code: 6 });
					store.set(id, data);
				},
			}),
		}),
	};
}

/** Behaves like Resend's client, which returns errors instead of throwing them. */
function fakeResend({ contacts = [], reject = {}, pageSize = 100 } = {}) {
	const state = { contacts: contacts.map((c, i) => ({ id: `c${i}`, unsubscribed: false, inSegment: true, ...c })), segments: [], outbox: [], broadcasts: [] };
	const run = (name, action) => async (input) => {
		const error = reject[name]?.(input);
		if (error) return { data: null, error };
		return { data: action(input), error: null };
	};
	const missing = { name: 'not_found', message: 'missing', statusCode: 404 };
	const find = (q) => state.contacts.find((c) => c.id === q.id || c.email === q.email);
	const page = (items, { after }) => {
		const start = after ? items.findIndex((item) => item.id === after) + 1 : 0;
		return { data: items.slice(start, start + pageSize), has_more: start + pageSize < items.length };
	};
	state.client = {
		emails: { send: run('send', (message) => { state.outbox.push(message); return { id: 'e' }; }) },
		segments: {
			list: run('segments', (options) => page(state.segments, options)),
			create: run('createSegment', ({ name }) => { state.segments.push({ id: 'seg', name }); return { id: 'seg' }; }),
		},
		contacts: {
			list: run('list', (options) => page(state.contacts.filter((c) => c.inSegment), options)),
			create: run('create', ({ email, segments }) => {
				state.contacts.push({ id: `new-${email}`, email, unsubscribed: false, inSegment: segments[0].id === 'seg' });
				return { id: `new-${email}` };
			}),
			update: async (q) => {
				if (!find(q)) return { data: null, error: missing };
				find(q).unsubscribed = q.unsubscribed;
				return { data: {}, error: null };
			},
			remove: async (q) => {
				if (!find(q)) return { data: null, error: missing };
				state.contacts = state.contacts.filter((c) => c !== find(q));
				return { data: {}, error: null };
			},
		},
		broadcasts: { create: run('broadcast', (message) => { state.broadcasts.push(message); return { id: 'b' }; }) },
	};
	return state;
}

function setup({ records, ...resendOptions } = {}) {
	const db = fakeDb(records);
	const resend = fakeResend(resendOptions);
	const app = createApp({
		db,
		verifyIdToken: async (token) => {
			if (token === 'bad') throw new Error('invalid');
			return { uid: token, email: `${token}@site.test` };
		},
		mailer: createMailer(() => resend.client, async () => {}),
		getConfig: () => config,
	});
	return { api: request(app), store: db.store, outbox: resend.outbox, resend };
}

const newsletter = { name: 'Dear Readers', subject: 'News', message: '<b>Hello</b>' };
const sendNewsletter = (api, body = newsletter) =>
	api.post('/api/newsletter').set('Authorization', 'Bearer admin').send(body);
const refuse = (name, statusCode) => () => ({ name, message: 'no', statusCode });
const people = { a: { email: 'a@x.com' }, b: { email: 'b@x.com' } };

test('newsletter is refused without the admin login', async () => {
	const { api, resend } = setup({ records: people });
	assert.equal((await api.post('/api/newsletter').send(newsletter)).status, 401);
	assert.equal((await api.post('/api/newsletter').set('Authorization', 'Bearer bad').send(newsletter)).status, 401);
	assert.equal((await api.post('/api/newsletter').set('Authorization', 'Bearer stranger').send(newsletter)).status, 403);
	assert.equal(resend.broadcasts.length, 0);
});

test('newsletter goes out as one broadcast, once per address, with an unsubscribe link', async () => {
	const { api, resend } = setup({ records: { ...people, dup: { email: 'A@x.com' } } });
	assert.deepEqual((await sendNewsletter(api)).body, { success: true, sent: 2, failed: 0 });
	assert.deepEqual(resend.contacts.map((c) => c.email).sort(), ['a@x.com', 'b@x.com']);
	assert.equal(resend.broadcasts.length, 1);
	const [sent] = resend.broadcasts;
	assert.equal(sent.send, true);
	assert.equal(sent.segmentId, 'seg');
	assert.match(sent.html, /<b>Hello<\/b>/);
	assert.match(sent.html, /https:\/\/site\.test\/default\.jpg/);
	assert.match(sent.html, /href="\{\{\{RESEND_UNSUBSCRIBE_URL\}\}\}"/);
});

test('newsletter handles more people than the daily email limit without using it', async () => {
	const records = Object.fromEntries(Array.from({ length: 235 }, (_, i) => [`s${i}`, { email: `s${i}@x.com` }]));
	const { api, resend, outbox } = setup({ records });
	assert.deepEqual((await sendNewsletter(api)).body, { success: true, sent: 235, failed: 0 });
	assert.deepEqual((await sendNewsletter(api)).body, { success: true, sent: 235, failed: 0 });
	assert.equal(resend.contacts.length, 235);
	assert.equal(resend.segments.length, 1);
	assert.equal(outbox.length, 0);
});

test('newsletter respects unsubscribes made in Resend and removals made on the site', async () => {
	const { api, store, resend } = setup({
		records: people,
		contacts: [{ email: 'a@x.com', unsubscribed: true }, { email: 'gone@x.com' }],
	});
	assert.deepEqual((await sendNewsletter(api)).body, { success: true, sent: 1, failed: 0 });
	assert.deepEqual([...store.keys()], ['b']);
	assert.equal(resend.contacts.some((c) => c.email === 'gone@x.com'), false);
	assert.equal(resend.contacts.find((c) => c.email === 'a@x.com').unsubscribed, true);
});

test('newsletter reports addresses Resend refuses', async () => {
	const bad = (c) => (c.email === 'a@x.com' ? { name: 'validation_error', message: 'no', statusCode: 422 } : null);
	const { api } = setup({ records: people, reject: { create: bad } });
	assert.deepEqual((await sendNewsletter(api)).body, { success: true, sent: 1, failed: 1 });
});

test('newsletter never claims success when it did not go out', async () => {
	const cases = [
		[{ list: refuse('invalid_api_key', 401) }, /safe to try again/],
		[{ create: refuse('daily_quota_exceeded', 429) }, /safe to try again/],
		[{ create: refuse('validation_error', 422) }, /was not sent/],
		[{ broadcast: refuse('validation_error', 403) }, /nobody was emailed/],
		[{ broadcast: refuse('application_error', null) }, /Check Broadcasts/],
	];
	for (const [reject, expected] of cases) {
		const { api, resend, store } = setup({ records: people, reject });
		const res = await sendNewsletter(api);
		assert.equal(res.status, 502);
		assert.equal(res.body.success, false);
		assert.match(res.body.error, expected);
		assert.equal(resend.broadcasts.length, 0);
		assert.equal(store.size, 2);
	}
});

test('newsletter rejects missing fields and unsafe image links', async () => {
	const { api } = setup({ records: people });
	const post = (body) => api.post('/api/newsletter').set('Authorization', 'Bearer admin').send(body);
	assert.equal((await post({ ...newsletter, subject: ' ' })).status, 400);
	assert.equal((await post({ ...newsletter, image: 'javascript:alert(1)' })).status, 400);
});

test('newsletter fields have length limits', async () => {
	const { api, resend } = setup({ records: people });
	for (const [field, length] of [['name', 101], ['subject', 201], ['message', 50001]]) {
		assert.equal((await sendNewsletter(api, { ...newsletter, [field]: 'x'.repeat(length) })).status, 400);
	}
	assert.equal(resend.broadcasts.length, 0);
});

test('a test newsletter can go to one other address, which is not subscribed', async () => {
	const { api, store, resend, outbox } = setup({ records: people });
	const post = (to) => api.post('/api/newsletter/test').set('Authorization', 'Bearer admin').send({ ...newsletter, to });
	assert.deepEqual((await post(' check@else.test ')).body, { success: true, to: 'check@else.test' });
	for (const to of ['', 'nope', 'a@x.com, b@x.com', ['a@x.com', 'b@x.com']]) {
		assert.equal((await post(to)).status, 400);
	}
	assert.deepEqual(outbox.map((email) => email.to), ['check@else.test']);
	assert.equal(store.size, 2);
	assert.equal(resend.contacts.length, 0);
	assert.equal(resend.broadcasts.length, 0);
});

test('test newsletters are rate limited', async () => {
	const { api, outbox } = setup({ records: people });
	const post = () => api.post('/api/newsletter/test').set('Authorization', 'Bearer admin').send(newsletter);
	for (let i = 0; i < 10; i += 1) assert.equal((await post()).status, 200);
	assert.equal((await post()).status, 429);
	assert.equal(outbox.length, 10);
});

test('without an address, a test newsletter goes only to the signed-in admin', async () => {
	const { api, resend, outbox } = setup({ records: people });
	const post = (token) => api.post('/api/newsletter/test').set('Authorization', `Bearer ${token}`).send(newsletter);
	assert.equal((await post('stranger')).status, 403);
	assert.deepEqual((await post('admin')).body, { success: true, to: 'admin@site.test' });
	assert.equal(resend.broadcasts.length, 0);
	assert.equal(resend.contacts.length, 0);
	assert.deepEqual(outbox.map(({ to, subject }) => [to, subject]), [['admin@site.test', '[Test] News']]);
	assert.doesNotMatch(outbox[0].html, /RESEND_UNSUBSCRIBE_URL/);
});

test('newsletter keeps line breaks in plain messages and leaves HTML layouts alone', async () => {
	const { api, resend } = setup({ records: people });
	await sendNewsletter(api, { ...newsletter, message: 'One\nTwo' });
	await sendNewsletter(api, { ...newsletter, message: '<p>One</p>\n<p>Two</p>' });
	assert.match(resend.broadcasts[0].html, /One<br>Two/);
	assert.match(resend.broadcasts[1].html, /<p>One<\/p>\n<p>Two<\/p>/);
});

test('broken, oversized and unknown requests get a JSON answer', async () => {
	const { api } = setup();
	const post = (body) => api.post('/api/subscribe').set('Content-Type', 'application/json').send(body);
	const answers = [
		[await post('{"firstname":'), 400],
		[await post(JSON.stringify({ firstname: 'x'.repeat(300000) })), 413],
		[await api.get('/api/nothing-here'), 404],
	];
	for (const [res, status] of answers) {
		assert.equal(res.status, status);
		assert.equal(res.body.success, false);
		assert.ok(res.body.error);
		assert.equal(res.headers['x-powered-by'], undefined);
	}
});

test('subscribe saves the person, escapes their name and sends one welcome email', async () => {
	const { api, store, outbox } = setup();
	const body = { firstname: '<img src=x>', lastname: 'Reader', email: ' New@X.com ' };
	assert.equal((await api.post('/api/subscribe').send(body)).status, 200);
	assert.equal((await api.post('/api/subscribe').send(body)).status, 200);
	assert.equal(store.size, 1);
	assert.equal([...store.values()][0].email, 'new@x.com');
	assert.equal(outbox.length, 1);
	assert.doesNotMatch(outbox[0].html, /<img src=x>/);
});

test('someone who unsubscribed in Resend can sign up again', async () => {
	const { api, resend } = setup({ contacts: [{ email: 'a@x.com', unsubscribed: true }] });
	await api.post('/api/subscribe').send({ firstname: 'A', lastname: 'B', email: 'a@x.com' });
	assert.equal(resend.contacts[0].unsubscribed, false);
});

test('subscribe still succeeds when the welcome email fails', async () => {
	const { api, store } = setup({ reject: { send: refuse('daily_quota_exceeded', 429) } });
	const res = await api.post('/api/subscribe').send({ firstname: 'A', lastname: 'B', email: 'a@x.com' });
	assert.equal(res.status, 200);
	assert.equal(store.size, 1);
});

test('subscribe rejects bad input', async () => {
	const { api, store } = setup();
	for (const body of [{}, { firstname: 'A', lastname: 'B', email: 'nope' }, { firstname: {}, lastname: 'B', email: 'a@x.com' }]) {
		assert.equal((await api.post('/api/subscribe').send(body)).status, 400);
	}
	assert.equal(store.size, 0);
});

test('unsubscribe works by signed link, mail-app button and typed email', async () => {
	const { api, store, resend } = setup({
		records: { ...people, c: { email: 'c@x.com' }, c2: { email: 'c@x.com' } },
		contacts: [{ email: 'a@x.com' }, { email: 'c@x.com' }],
	});
	assert.equal((await api.post('/api/unsubscribe').send({ id: 'a', token: createToken('a', 'secret') })).status, 200);
	const query = new URLSearchParams({ id: 'b', token: createToken('b', 'secret') });
	assert.equal((await api.post(`/api/unsubscribe?${query}`).type('form').send('List-Unsubscribe=One-Click')).status, 200);
	assert.equal((await api.post('/api/unsubscribe').send({ email: 'C@x.com' })).status, 200);
	assert.equal(store.size, 0);
	assert.equal(resend.contacts.length, 0);
});

test('unsubscribe refuses a forged link and does not reveal who subscribes', async () => {
	const { api, store } = setup({ records: people });
	assert.equal((await api.post('/api/unsubscribe').send({ id: 'b', token: createToken('a', 'secret') })).status, 400);
	const res = await api.post('/api/unsubscribe').send({ email: 'nobody@x.com' });
	assert.deepEqual(res.body, { success: true });
	assert.equal(store.size, 2);
});

test('the public forms are rate limited', async () => {
	const { api } = setup();
	let last;
	for (let i = 0; i < 11; i += 1) last = await api.post('/api/unsubscribe').send({ email: 'x@x.com' });
	assert.equal(last.status, 429);
});

test('only the site itself may call the API from a browser', async () => {
	const { api } = setup();
	const allowed = async (origin) =>
		(await api.options('/api/subscribe').set('Origin', origin)).headers['access-control-allow-origin'];
	assert.equal(await allowed('https://tlgriffinbooks.com'), 'https://tlgriffinbooks.com');
	assert.equal(await allowed('https://deploy-preview-92--tlgriffinbooks.netlify.app'), 'https://deploy-preview-92--tlgriffinbooks.netlify.app');
	assert.equal(await allowed('https://evil.example'), undefined);
	assert.equal(await allowed('https://tlgriffinbooks.com.evil.example'), undefined);
});
