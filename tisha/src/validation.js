// Checks shared by every form. Each returns a message to show, or '' when the value is fine.
// The limits match the server's, which checks everything again.

const LOOKS_LIKE_EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;.]+(\.[^\s@<>"',;.]+)+$/;

export const required = (message, max = Infinity) => (value) => {
	const length = value.trim().length;
	if (!length) return message;
	return length > max ? `Please use ${max.toLocaleString('en-US')} characters or fewer.` : '';
};

export const email = (value) => {
	const address = value.trim();
	if (!address) return 'Please enter your email address.';
	return address.length <= 254 && LOOKS_LIKE_EMAIL.test(address)
		? ''
		: 'Please enter a full email address, like name@example.com.';
};

export const optionalHttpsUrl = (value) => {
	const link = value.trim();
	if (!link || (URL.canParse(link) && new URL(link).protocol === 'https:')) return '';
	return 'Please paste a full link that starts with https://';
};
