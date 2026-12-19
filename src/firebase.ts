import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { isStandalone } from './lib/standalone'

const HOSTING_DOMAIN = 'later-af164.web.app'

// The installed app signs in with a redirect. Safari's tracking protection breaks that redirect
// when it goes through another domain, so there it finishes on our own domain (Firebase Hosting
// serves the /__/auth/ handler on web.app too). Browser tabs keep the default popup flow.
const authDomain =
  isStandalone() && window.location.hostname === HOSTING_DOMAIN ? HOSTING_DOMAIN : 'later-af164.firebaseapp.com'

// Firebase web config is not a secret; access is controlled by security rules (see docs/SPEC.md).
const firebaseConfig = {
  apiKey: 'AIzaSyB8vukhcyqcqa62haun6tSOwfenGhmVgLQ',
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
