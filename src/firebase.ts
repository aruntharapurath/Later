import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

// Firebase web config is not a secret; access is controlled by security rules (see docs/SPEC.md).
const firebaseConfig = {
  apiKey: 'AIzaSyB8vukhcyqcqa62haun6tSOwfenGhmVgLQ',
  authDomain: 'later-af164.firebaseapp.com',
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
