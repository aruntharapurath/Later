import { GoogleAuthProvider, signInWithPopup, signInWithRedirect } from 'firebase/auth'
import { auth } from '../firebase'

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

const FALL_BACK_TO_REDIRECT = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
])

export async function signInWithGoogle(): Promise<void> {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  if (isStandalone()) return signInWithRedirect(auth, provider)
  try {
    await signInWithPopup(auth, provider)
  } catch (err) {
    const code = (err as { code?: string }).code ?? ''
    if (FALL_BACK_TO_REDIRECT.has(code)) return signInWithRedirect(auth, provider)
    throw err
  }
}

export function authErrorMessage(err: unknown): string | null {
  const code = (err as { code?: string }).code ?? ''
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
      return null
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled. Turn it on in the Firebase console under Authentication → Sign-in method.'
    case 'auth/unauthorized-domain':
      return 'This domain is not authorised for sign-in. Add it in Firebase Authentication → Settings → Authorized domains.'
    case 'auth/network-request-failed':
      return 'No connection. Check your network and try again.'
    default:
      return `Sign-in failed${code ? ` (${code})` : ''}. Please try again.`
  }
}
