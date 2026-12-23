import React from 'react';

const DEFAULT_IMAGE = '/Newsletter-Welcome-template.jpg';
const TEXT = 'font: 16px/1.6 sans-serif; color: #46250f; padding: 10px 24px;';

const escapeHtml = (text) =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The server does the same in lib/emails.js, so the preview matches the email.
const HAS_LAYOUT_TAGS = /<(p|div|br|ul|ol|table|h[1-6]|blockquote)\b/i;
const withLineBreaks = (message) =>
	HAS_LAYOUT_TAGS.test(message) ? message : message.replace(/\r?\n/g, '<br>');

/**
 * What subscribers will see. The message may contain HTML, so it is shown in a sandboxed
 * frame, where a pasted script can't run or reach the dashboard.
 */
export default function PreviewEmail({ name, message, image }) {
	const html = `
		<body style="margin: 0; background: #e6e2df;">
			<div style="max-width: 600px; margin: auto; background: #fff;">
				<img src="${escapeHtml(image || DEFAULT_IMAGE)}" alt="Newsletter picture" style="display: block; width: 100%;">
				<div style="${TEXT}">${escapeHtml(name || 'Dear Readers')},</div>
				<div style="${TEXT}">${withLineBreaks(message) || 'Your message shows here as you type.'}</div>
			</div>
			<p style="text-align: center; padding: 16px; font: 13px/1.5 sans-serif; color: #72320a;">
				You received this email because you signed up for T.L. Griffin's newsletter.<br>
				Follow along on Facebook<br>
				Unsubscribe
			</p>
		</body>`;
	return (
		<iframe
			title="Newsletter preview"
			sandbox=""
			srcDoc={html}
			style={{ width: '100%', height: 640, border: '1px solid #a08b7d', background: '#fff' }}
		/>
	);
}
