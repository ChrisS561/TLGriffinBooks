const functions = require('firebase-functions/v1');
const { defineSecret, defineString } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { Resend } = require('resend');
const { createApp } = require('./app');
const { createMailer } = require('./lib/mailer');

// Secrets live in Google Secret Manager, never in this repository.
const resendApiKey = defineSecret('RESEND_API_KEY');
const unsubscribeSecret = defineSecret('UNSUBSCRIBE_SECRET');

// No default on purpose: this must be an address on a domain verified in Resend.
const fromEmail = defineString('FROM_EMAIL');
const siteUrl = defineString('SITE_URL', { default: 'https://tlgriffinbooks.com' });
const defaultImageUrl = defineString('DEFAULT_IMAGE_URL', {
	default: 'https://tlgriffinbooks.com/Newsletter-Welcome-template.jpg',
});
const adminUid = defineString('ADMIN_UID', { default: 'c51rsI0jJuSD5rXpnLMyL3BQurJ2' });

// On Cloud Functions this uses the project's own identity, so no key file is needed.
initializeApp();

const app = createApp({
	db: getFirestore(),
	verifyIdToken: (idToken) => getAuth().verifyIdToken(idToken),
	mailer: createMailer(() => new Resend(resendApiKey.value().trim())),
	getConfig: () => ({
		adminUid: adminUid.value(),
		apiUrl: `https://us-central1-${process.env.GCLOUD_PROJECT}.cloudfunctions.net/api`,
		defaultImageUrl: defaultImageUrl.value(),
		fromEmail: fromEmail.value(),
		siteUrl: siteUrl.value(),
		unsubscribeSecret: unsubscribeSecret.value(),
	}),
});

exports.api = functions
	.runWith({
		secrets: [resendApiKey, unsubscribeSecret],
		timeoutSeconds: 300,
		maxInstances: 5,
	})
	.https.onRequest(app);
