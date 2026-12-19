'use client'

import AuthProvider from '@/components/auth/AuthProvider/AuthProvider'
import ToastProvider from '@/components/ui/Toast/ToastProvider'
import ConsentBanner from '@/components/analytics/ConsentBanner/ConsentBanner'
import AnalyticsTracker from '@/components/analytics/AnalyticsTracker/AnalyticsTracker'

/* Contextes client globaux : session Supabase, notifications et mesure d'audience. */
export default function Providers({ children }) {
  return (
    <AuthProvider>
      <AnalyticsTracker />
      <ToastProvider>{children}</ToastProvider>
      <ConsentBanner />
    </AuthProvider>
  )
}
