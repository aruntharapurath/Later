import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { isStandalone } from './lib/standalone'

// getlater.web.app is the main address; later-af164.web.app keeps working for older installs.
export const HOSTING_DOMAINS = ['getlater.web.app', 'later-af164.web.app']

// The installed app signs in with a redirect. Safari's tracking protection breaks that redirect
// when it goes through another domain, so there it finishes on our own domain (Firebase Hosting
// serves the /__/auth/ handler on web.app too). Browser tabs keep the default popup flow.
const host = window.location.hostname
const authDomain =
  isStandalone() && HOSTING_DOMAINS.includes(host) ? host : 'later-af164.firebaseapp.com'

// The API key comes from .env.local here, or the VITE_FIREBASE_API_KEY secret in GitHub Actions.
// It still ends up in the built app: access is controlled by security rules (see docs/SPEC.md).
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain,
  projectId: 'later-af164',
  storageBucket: 'later-af164.firebasestorage.app',
  messagingSenderId: '283131568595',
  appId: '1:283131568595:web:937284c042dc43f01bcf26',
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})
