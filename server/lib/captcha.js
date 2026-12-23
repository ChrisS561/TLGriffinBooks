const ACTION = 'subscribe'; // tisha/src/captcha.js sends the same name.
const LOWEST_SCORE = 0.5; // From 0 (surely a bot) to 1 (surely a person).
const TIMEOUT_MS = 5000;

/**
 * Asks Google reCAPTCHA whether a signup looks like a real person.
 *
 * @param {object} deps
 * @param {string} deps.projectId
 * @param {() => string} deps.getSiteKey Read per call. Empty turns the check off.
 * @param {() => Promise<string>} deps.getAccessToken The function's own Google identity, so there is no secret key.
 * @returns {(visitor: {token: string, ip: string, userAgent: string}) => Promise<boolean>}
 *   False when Google is unsure or can't be asked. It never throws.
 */
function createCaptcha({ projectId, getSiteKey, getAccessToken, fetch = globalThis.fetch }) {
	return async ({ token, ip, userAgent }) => {
		const siteKey = getSiteKey();
		if (!siteKey) return true;
		if (!token) {
			console.log('Signup check: no captcha token.');
			return false;
		}
		try {
			const response = await fetch(
				`https://recaptchaenterprise.googleapis.com/v1/projects/${projectId}/assessments`,
				{
					method: 'POST',
					headers: {
						Authorization: `Bearer ${await getAccessToken()}`,
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({
						event: { token, siteKey, userIpAddress: ip, userAgent, expectedAction: ACTION },
					}),
					signal: AbortSignal.timeout(TIMEOUT_MS),
				}
			);
			if (!response.ok) throw new Error(`Google answered ${response.status}`);
			const { tokenProperties, riskAnalysis } = await response.json();
			if (!tokenProperties?.valid || tokenProperties.action !== ACTION) {
				console.log('Signup check: captcha token refused:', tokenProperties?.invalidReason || 'wrong action');
				return false;
			}
			const score = riskAnalysis?.score ?? 0;
			console.log('Signup check: score', score);
			return score >= LOWEST_SCORE;
		} catch (error) {
			console.error('Signup check failed, so this signup needs a confirmation email:', error.message);
			return false;
		}
	};
}

module.exports = { createCaptcha };
