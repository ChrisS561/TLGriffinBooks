// Google reCAPTCHA, the kind that shows no puzzle. The key is public. Without one, as on a
// local copy, signups are sent without a check.
const SITE_KEY = process.env.REACT_APP_RECAPTCHA_SITE_KEY;
const ACTION = 'subscribe'; // server/lib/captcha.js expects the same name.
const TIMEOUT_MS = 5000;

let loading;

/** Loads Google's script the first time it is needed. Safe to call more than once. */
export function loadCaptcha() {
	if (!SITE_KEY) return Promise.resolve();
	loading ??= new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = `https://www.google.com/recaptcha/enterprise.js?render=${encodeURIComponent(SITE_KEY)}`;
		script.async = true;
		script.onload = () => window.grecaptcha.enterprise.ready(resolve);
		script.onerror = () => {
			script.remove();
			loading = undefined; // so the next try loads it again
			reject(new Error('The captcha did not load.'));
		};
		document.head.append(script);
	});
	return loading;
}

/**
 * Returns a token for the server to check, or undefined when Google is blocked or slow.
 * The signup still goes through: the server then asks for a confirmation by email.
 */
export async function getCaptchaToken() {
	if (!SITE_KEY) return undefined;
	let timer;
	const tooSlow = new Promise((resolve) => {
		timer = setTimeout(resolve, TIMEOUT_MS);
	});
	const ask = async () => {
		await loadCaptcha();
		return window.grecaptcha.enterprise.execute(SITE_KEY, { action: ACTION });
	};
	try {
		return await Promise.race([ask(), tooSlow]);
	} catch (error) {
		console.warn(error);
		return undefined;
	} finally {
		clearTimeout(timer);
	}
}
