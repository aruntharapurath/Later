import { useState } from 'react'
import { authErrorMessage, signInWithGoogle } from './auth'
import { useStore } from './store'

/** A "sign in with Google" button's action, busy state and error message. */
export function useSignIn() {
  const { authError } = useStore()
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const signIn = async () => {
    setBusy(true)
    setError(null)
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return { signIn, busy, message: error ?? authError }
}
