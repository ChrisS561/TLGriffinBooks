import { afterEach, beforeEach, expect, test, vi } from 'vitest';

let captcha;
const script = () => document.querySelector('script[src*="recaptcha"]');

beforeEach(async () => {
	vi.resetModules();
	vi.stubEnv('REACT_APP_RECAPTCHA_SITE_KEY', 'site-key');
	vi.spyOn(console, 'warn').mockImplementation(() => {});
	captcha = await import('./captcha');
});
afterEach(() => {
	script()?.remove();
	delete window.grecaptcha;
	vi.useRealTimers();
	vi.unstubAllEnvs();
});

test('loads once and returns a token', async () => {
	const execute = vi.fn(async () => 'token');
	captcha.loadCaptcha();
	const asked = captcha.getCaptchaToken();
	expect(document.querySelectorAll('script[src*="recaptcha"]').length).toBe(1);
	window.grecaptcha = { enterprise: { ready: (run) => run(), execute } };
	script().onload();
	expect(await asked).toBe('token');
	expect(execute).toHaveBeenCalledWith('site-key', { action: 'subscribe' });
});

test('a blocked script gives no token, and the next try loads it again', async () => {
	const asked = captcha.getCaptchaToken();
	script().onerror();
	expect(await asked).toBeUndefined();
	expect(script()).toBeNull();
	captcha.loadCaptcha();
	expect(script()).toBeTruthy();
});

test('a slow script does not hold up the signup', async () => {
	vi.useFakeTimers();
	const asked = captcha.getCaptchaToken();
	await vi.advanceTimersByTimeAsync(5000);
	expect(await asked).toBeUndefined();
});
