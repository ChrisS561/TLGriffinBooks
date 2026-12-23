const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../app');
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

function setup({ records, sendEmail } = {}) {
	const db = fakeDb(records);
	const outbox = [];
	const app = createApp({
		db,
		verifyIdToken: async (token) => {
			if (token === 'bad') throw new Error('invalid');
			return { uid: token };
		},
		sendEmail: async (message) => {
			if (sendEmail) await sendEmail(message);
			outbox.push(message);
		},
		getConfig: () => config,
	});
	return { api: request(app), store: db.store, outbox };
}

const newsletter = { name: 'Dear Readers', subject: 'News', message: '<b>Hello</b>' };
const people = { a: { email: 'a@x.com' }, b: { email: 'b@x.com' } };

test('newsletter is refused without the admin login', async () => {
	const { api, outbox } = setup({ records: people });
	assert.equal((await api.post('/api/newsletter').send(newsletter)).status, 401);
	assert.equal((await api.post('/api/newsletter').set('Authorization', 'Bearer bad').send(newsletter)).status, 401);
	assert.equal((await api.post('/api/newsletter').set('Authorization', 'Bearer stranger').send(newsletter)).status, 403);
	assert.equal(outbox.length, 0);
});

test('newsletter goes once to each address with its own unsubscribe link', async () => {
	const { api, outbox } = setup({ records: { ...people, dup: { email: 'A@x.com' } } });
	const res = await api.post('/api/newsletter').set('Authorization', 'Bearer admin').send(newsletter);
	assert.deepEqual(res.body, { success: true, sent: 2, failed: 0 });
	assert.deepEqual(outbox.map((m) => m.to).sort(), ['a@x.com', 'b@x.com']);
	assert.notEqual(outbox[0].headers['List-Unsubscribe'], outbox[1].headers['List-Unsubscribe']);
	assert.match(outbox[0].html, /<b>Hello<\/b>/);
	assert.match(outbox[0].html, /https:\/\/site\.test\/default\.jpg/);
});

test('newsletter reports partial and total failure', async () => {
	const partial = setup({ records: people, sendEmail: async (m) => { if (m.to === 'a@x.com') throw new Error('no'); } });
	const one = await partial.api.post('/api/newsletter').set('Authorization', 'Bearer admin').send(newsletter);
	assert.deepEqual(one.body, { success: true, sent: 1, failed: 1 });
	const total = setup({ records: people, sendEmail: async () => { throw new Error('no'); } });
	const none = await total.api.post('/api/newsletter').set('Authorization', 'Bearer admin').send(newsletter);
	assert.equal(none.status, 502);
	assert.equal(none.body.success, false);
});

test('newsletter rejects missing fields and unsafe image links', async () => {
	const { api } = setup({ records: people });
	const post = (body) => api.post('/api/newsletter').set('Authorization', 'Bearer admin').send(body);
	assert.equal((await post({ ...newsletter, subject: ' ' })).status, 400);
	assert.equal((await post({ ...newsletter, image: 'javascript:alert(1)' })).status, 400);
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

test('subscribe still succeeds when the welcome email fails', async () => {
	const { api, store } = setup({ sendEmail: async () => { throw new Error('no'); } });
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
	const { api, store } = setup({ records: { ...people, c: { email: 'c@x.com' }, c2: { email: 'c@x.com' } } });
	assert.equal((await api.post('/api/unsubscribe').send({ id: 'a', token: createToken('a', 'secret') })).status, 200);
	const query = new URLSearchParams({ id: 'b', token: createToken('b', 'secret') });
	assert.equal((await api.post(`/api/unsubscribe?${query}`).type('form').send('List-Unsubscribe=One-Click')).status, 200);
	assert.equal((await api.post('/api/unsubscribe').send({ email: 'C@x.com' })).status, 200);
	assert.equal(store.size, 0);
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
