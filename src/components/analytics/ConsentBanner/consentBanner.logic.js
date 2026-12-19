'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { CONSENT_EVENT, getConsent, setConsent, trackPageView } from '@/lib/analytics/tracker'

/* Visible tant qu'aucun choix n'est enregistré, sauf dans l'espace admin (jamais mesuré) */
export function useConsentBanner() {
  const pathname = usePathname()
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const read = () => setPending(getConsent() === null)
    read()
    window.addEventListener(CONSENT_EVENT, read)
    return () => window.removeEventListener(CONSENT_EVENT, read)
  }, [])

  return {
    visible: pending && !/^\/admin(\/|$)/.test(pathname),
    accept: () => {
      setConsent(true)
      trackPageView(pathname)
    },
    refuse: () => setConsent(false),
  }
}
