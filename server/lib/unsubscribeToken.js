const crypto = require('crypto');

// Each subscriber gets a link only we could have made, so nobody can use it to
// remove somebody else.
function createToken(subscriberId, secret) {
	return crypto.createHmac('sha256', secret).update(subscriberId).digest('base64url');
}

function isValidToken(subscriberId, token, secret) {
	const expected = Buffer.from(createToken(subscriberId, secret));
	const received = Buffer.from(String(token));
	return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

module.exports = { createToken, isValidToken };
