# Website

The public site and Tisha's dashboard: React and Material UI, built with [Vite](https://vite.dev). Needs Node 22.12 or newer.

```
npm install
npm start        # http://localhost:3000
npm test
npm run build    # writes the finished site to build/
```

Netlify builds and publishes `main` by itself, and makes a preview for every pull request.

If the site starts using a new outside service, add its address to `Content-Security-Policy` in `public/_headers`, or browsers will block it.

## Settings

These live in Netlify. To run the site locally, put them in a `.env.local` file here, which git ignores. They are built into the public site, so never put a private key in one.

| Name | What it is |
|---|---|
| `REACT_APP_API_KEY`, `REACT_APP_AUTH_DOMAIN`, `REACT_APP_PROJECT_ID`, `REACT_APP_MESSAGING_SENDER_ID`, `REACT_APP_APP_ID` | Firebase web app settings |
| `REACT_APP_FIREBASE_STORAGE_PATH` | Storage folder shown on the dashboard's Images screen |
| `REACT_APP_STRIPE_URL` | Stripe link behind "Buy Now" |
| `REACT_APP_CLIENT_MANUAL` | Link to the client manual |
| `REACT_APP_RECAPTCHA_SITE_KEY` | Optional. Public reCAPTCHA key for the signup form. See the server's README |
| `REACT_APP_API_URL` | Optional. Overrides the email server's address |
