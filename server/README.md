# Server

One Firebase function, `api`, that handles newsletter signup, unsubscribing and sending newsletters.

## Deploy

Needs Node 22 and the [Firebase CLI](https://firebase.google.com/docs/cli), signed in to an account with access to the `tlgriffinbooks` project. From this folder:

```
npm ci
firebase functions:secrets:set SENDGRID_API_KEY     # paste the new SendGrid key
firebase functions:secrets:set UNSUBSCRIBE_SECRET   # paste the output of: openssl rand -hex 32
firebase deploy --only functions
```

The first deploy asks for `FROM_EMAIL`. It must be a sender verified in SendGrid.
The address used before is shown by `firebase functions:config:get client.email_address`.

Keep `UNSUBSCRIBE_SECRET` the same afterwards. Changing it breaks the unsubscribe links in emails already sent.

`firestore.rules` and `storage.rules` match what is live. Deploy changes to them with `firebase deploy --only firestore:rules,storage`.

## Test

`npm test` runs without Firebase or SendGrid, and sends no email.
