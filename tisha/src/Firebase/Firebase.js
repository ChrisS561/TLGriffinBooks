import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const envApiKey = process.env.REACT_APP_API_KEY;
const envAuth = process.env.REACT_APP_AUTH_DOMAIN;
const envProject = process.env.REACT_APP_PROJECT_ID;
const envMessage = process.env.REACT_APP_MESSAGING_SENDER_ID;
const envApp = process.env.REACT_APP_APP_ID;

const firebaseConfig = {
	apiKey: envApiKey,
	authDomain: envAuth,
	projectId: envProject,
	// The bucket always belongs to this project; a separate setting had drifted to an old one.
	storageBucket: `${envProject}.appspot.com`,
	messagingSenderId: envMessage,
	appId: envApp,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
// Email and password only, so the code for Google-style pop-up sign-ins is left out.
const auth = initializeAuth(app, {
	persistence: [indexedDBLocalPersistence, browserLocalPersistence],
});
const storage = getStorage(app);

export { db, auth, storage };
