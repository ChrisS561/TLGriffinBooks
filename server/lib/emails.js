const FACEBOOK_URL = 'https://www.facebook.com/tisha.griffin.969';
const AUTHOR = 'T.L. Griffin';

function escapeHtml(value) {
	return String(value)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

const STYLES = `<style type="text/css">

    /* Reset styles */
    html, body {
      margin: 0;
      padding: 0;
      height: 100% !important;
      width: 100% !important;
    }

    * {
      -ms-text-size-adjust: 100%;
      -webkit-text-size-adjust: 100%;
    }

    table, td {
      mso-table-lspace: 0pt;
      mso-table-rspace: 0pt;
    }

    table {
      border-spacing: 0 !important;
    }

    img {
      -ms-interpolation-mode: bicubic;
    }

    /* Responsive styles */
    @media screen and (max-width: 600px) {
      .email-container {
        width: 100% !important;
      }

      img[class="fluid"],
      img[class="fluid-centered"] {
        width: 100% !important;
        max-width: 100% !important;
        height: auto !important;
        margin: auto !important;
        display: block !important;
      }

      td[class="stack-column"],
      td[class="stack-column-center"] {
        display: block !important;
        width: 100% !important;
        direction: ltr !important;
      }

      td[class="stack-column-center"] {
        text-align: center !important;
      }

      /* Data Table Styles */
      td[class="data-table-th"],
      td[class="data-table-td"],
      td[class="data-table-td-title"] {
        display: block !important;
        width: 100% !important;
        border: 0 !important;
      }

      td[class="data-table-td-title"] {
        font-weight: bold;
        color: #333333;
        padding: 10px 0 0 0 !important;
        border-top: 2px solid #eeeeee !important;
      }

      td[class="data-table-td"] {
        padding: 5px 0 0 0 !important;
      }

      td[class="data-table-mobile-divider"] {
        display: block !important;
        height: 20px;
      }
    }

  </style>`;

const paragraph = (html) => `
                <tr>
                  <td style="padding: 10px 24px; font-family: sans-serif; font-size: 16px; line-height: 1.6; color: #46250F; text-align: left;">
                    ${html}
                  </td>
                </tr>`;

const FOOTER_LINK = 'color: #72320A; text-decoration: underline;';

const subscriberFooter = (unsubscribeUrl) => `
              You received this email because you signed up for ${AUTHOR}'s newsletter.
              <br><br>Follow along on
              <a href="${FACEBOOK_URL}" style="${FOOTER_LINK}">Facebook</a>
              <br><br>
              <a href="${escapeHtml(unsubscribeUrl)}" style="${FOOTER_LINK}">Unsubscribe</a>`;

function layout({ title, heading, imageUrl, body, footer }) {
	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${escapeHtml(title)}</title>
  ${STYLES}
</head>
<body bgcolor="#E6E2DF" style="margin: 0; padding: 0; -webkit-text-size-adjust: none; -ms-text-size-adjust: none;">
  <table cellpadding="0" cellspacing="0" border="0" height="100%" width="100%" bgcolor="#E6E2DF" style="border-collapse: collapse;">
    <tr>
      <td>
        <table border="0" width="600" cellpadding="0" cellspacing="0" align="center" style="width: 600px; margin: auto;" class="email-container">
          ${heading ? `<tr>
            <td style="padding: 12px 0; text-align: center; font-family: sans-serif; font-size: 15px; color: #72320A;">${escapeHtml(heading)}</td>
          </tr>` : ''}
          <tr>
            <td>
              <table border="0" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="border: 1px solid #e0e0e0; border-radius: 5px;">
                <tr>
                  <td valign="middle" align="center">
                    <img src="${escapeHtml(imageUrl)}" alt="${AUTHOR}'s newsletter" width="600" border="0" style="display: block; margin: auto; width: 100%; max-width: 600px; height: auto;" class="fluid">
                  </td>
                </tr>${body}
              </table>
            </td>
          </tr>
          <tr>
            <td style="text-align: center; padding: 4% 0; font-family: sans-serif; font-size: 13px; line-height: 1.5; color: #72320A;">${footer}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Keeps the line breaks of a plain message. The dashboard's PreviewEmail.js does the same.
const HAS_LAYOUT_TAGS = /<(p|div|br|ul|ol|table|h[1-6]|blockquote)\b/i;
const withLineBreaks = (message) =>
	HAS_LAYOUT_TAGS.test(message) ? message : message.replace(/\r?\n/g, '<br>');

// `message` is written by the signed-in admin and may contain HTML on purpose.
function newsletterEmail({ name, subject, message, imageUrl, unsubscribeUrl }) {
	return {
		subject,
		html: layout({
			title: subject,
			imageUrl,
			body: paragraph(`${escapeHtml(name)},`) + paragraph(withLineBreaks(message)),
			footer: subscriberFooter(unsubscribeUrl),
		}),
	};
}

function welcomeEmail({ firstname, imageUrl, unsubscribeUrl }) {
	const lines = [
		"Thank you for joining my newsletter. I'm so glad you're here!",
		"As a subscriber, you'll get sneak peeks of upcoming work, behind-the-scenes stories, and special offers, along with news about books and events.",
		"If you have a thought, a question, or a topic you'd like me to write about, just reply to this email. I'd love to hear from you.",
		'With gratitude,',
		AUTHOR,
	];
	const title = `Welcome to ${AUTHOR}'s newsletter`;
	return {
		subject: "Welcome! I'm so glad you're here",
		html: layout({
			title,
			heading: title,
			imageUrl,
			body: [`Dear ${escapeHtml(firstname)},`, ...lines].map(paragraph).join(''),
			footer: subscriberFooter(unsubscribeUrl),
		}),
		text: [`Dear ${firstname},`, ...lines, `Unsubscribe: ${unsubscribeUrl}`].join('\n\n'),
	};
}

/** Leaves out the typed name, which a bot could use to send its own text to a stranger. */
function confirmEmail({ imageUrl, confirmUrl }) {
	const title = `Confirm your email for ${AUTHOR}'s newsletter`;
	const intro = `Someone, hopefully you, asked to join ${AUTHOR}'s newsletter with this address. Please confirm that it was you:`;
	const ignore = "If it wasn't you, ignore this email and you won't hear from me again. The link works for a week.";
	const button = `<a href="${escapeHtml(confirmUrl)}" style="display: inline-block; padding: 12px 24px; background: #72320A; color: #ffffff; text-decoration: none;">Confirm my email</a>`;
	return {
		subject: title,
		html: layout({
			title,
			heading: title,
			imageUrl,
			body: [intro, button, ignore].map(paragraph).join(''),
			footer: 'You are not on the list yet.',
		}),
		text: [intro, confirmUrl, ignore].join('\n\n'),
	};
}

module.exports = { confirmEmail, escapeHtml, newsletterEmail, welcomeEmail };
