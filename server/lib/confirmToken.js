const { createToken, isValidToken } = require('./unsubscribeToken');

const VALID_MS = 7 * 24 * 60 * 60 * 1000;
// Keeps these signatures apart from unsubscribe links, which use the same secret.
const signed = (data) => `confirm:${data}`;

/** Packs a signup into a link, so nothing is saved until the person confirms. */
function createConfirmation(signup, secret, now = Date.now()) {
	const data = Buffer.from(JSON.stringify({ ...signup, expires: now + VALID_MS })).toString('base64url');
	return { data, token: createToken(signed(data), secret) };
}

/** Returns the signup, or null when the link was changed or is too old. */
function readConfirmation({ data, token }, secret, now = Date.now()) {
	if (!data || !isValidToken(signed(data), token, secret)) return null;
	const { expires, ...signup } = JSON.parse(Buffer.from(data, 'base64url').toString());
	return expires > now ? signup : null;
}

module.exports = { createConfirmation, readConfirmation };
