'use client'

import { useState } from 'react'
import { getBrowserClient } from '@/lib/supabase/browserClient'
import { authErrorMessage } from '@/lib/auth/errors'

/* Connexion à l'espace admin : compte Google de l'équipe, ou e-mail et mot de passe */
export function useAdminLogin() {
  const [values, setValues] = useState({ email: '', password: '' })
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)

  const signInWithGoogle = async () => {
    setPending('google')
    setError(null)
    const { error: oauthError } = await getBrowserClient().auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/connexion/confirmation?suite=%2Fadmin`,
        queryParams: { prompt: 'select_account' },
      },
    })
    if (oauthError) {
      setPending(null)
      setError(
        /provider is not enabled|Unsupported provider/i.test(oauthError.message)
          ? 'La connexion Google n’est pas encore activée : utilisez l’e-mail et le mot de passe.'
          : authErrorMessage(oauthError)
      )
    }
  }

  const signInWithPassword = async (event) => {
    event.preventDefault()
    if (!values.email.trim() || !values.password) {
      setError('Indiquez l’e-mail et le mot de passe.')
      return
    }
    setPending('password')
    setError(null)
    const { error: signInError } = await getBrowserClient().auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    })
    setPending(null)
    if (signInError) setError(authErrorMessage(signInError))
  }

  const bind = (name) => ({
    value: values[name],
    onChange: (event) => setValues((current) => ({ ...current, [name]: event.target.value })),
  })

  return { bind, pending, error, signInWithGoogle, signInWithPassword }
}
