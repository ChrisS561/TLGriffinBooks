# Server

One Firebase function, `api`, that handles newsletter signup, unsubscribing and sending newsletters.

## Deploy

Needs Node 22 and the [Firebase CLI](https://firebase.google.com/docs/cli), signed in to an account with access to the `tlgriffinbooks` project. From this folder:

```
npm ci
firebase functions:secrets:set RESEND_API_KEY       # paste the Resend key (Full access)
firebase functions:secrets:set UNSUBSCRIBE_SECRET   # paste the output of: openssl rand -hex 32
firebase deploy --only functions
```

The first deploy asks for `FROM_EMAIL`. It must be an address on a domain verified in Resend.
The address used before is shown by `firebase functions:config:get client.email_address`.

Keep `UNSUBSCRIBE_SECRET` the same afterwards. Changing it breaks the unsubscribe links in emails already sent.

`firestore.rules` and `storage.rules` match what is live. Deploy changes to them with `firebase deploy --only firestore:rules,storage`.

## Email

Email goes through [Resend](https://resend.com).

- **Welcome emails** are ordinary emails. The free plan allows 100 a day and 3,000 a month. Over that, the signup is still saved but no welcome email goes out, and the function log says so.
- **Newsletters** are Resend broadcasts, which have no daily limit. The free plan allows 1,000 contacts. Before each one, the server copies the Firestore list to the "Newsletter subscribers" segment, and removes people who unsubscribed. Don't edit that segment by hand.

The dashboard's "Send test" button uses `/api/newsletter/test`, which emails only the address typed next to it (the signed-in admin's own by default) and counts as one ordinary email.

The key needs Full access because the server manages contacts. Delivery results are under Broadcasts in Resend.

## Captcha

Google reCAPTCHA scores each signup without showing a puzzle. Below 0.5, or when Google can't be reached, the person gets an email with a link and joins the list only after confirming. Unsubscribing has no captcha, so it always works.

It needs three things in the `tlgriffinbooks` Google Cloud project:

- the reCAPTCHA Enterprise API turned on
- a score-based website key for `tlgriffinbooks.com`, saved here as `RECAPTCHA_SITE_KEY` and in Netlify as `REACT_APP_RECAPTCHA_SITE_KEY`
- the reCAPTCHA Enterprise Agent role for the account the function runs as

There is no secret key. Leave `RECAPTCHA_SITE_KEY` empty to turn the captcha off. Google allows 10,000 checks a month for free. The function log shows each score.

## Test

`npm test` runs without Firebase or Resend, and sends no email.
