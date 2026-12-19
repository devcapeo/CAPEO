'use client'

import { useEffect, useState } from 'react'
import Card from '@/components/ui/Card/Card'
import Checkbox from '@/components/ui/Checkbox/Checkbox'
import { CONSENT_EVENT, getConsent, setConsent } from '@/lib/analytics/tracker'
import styles from './AnalyticsOptOut.module.css'

/* Accord ou retrait pour la mesure d'audience, mémorisé dans ce navigateur */
export default function AnalyticsOptOut() {
  const [accepted, setAccepted] = useState(null)

  useEffect(() => {
    const read = () => setAccepted(getConsent() === 'granted')
    read()
    window.addEventListener(CONSENT_EVENT, read)
    return () => window.removeEventListener(CONSENT_EVENT, read)
  }, [])

  if (accepted === null) return null

  return (
    <div id="mesure-audience" className={styles.wrapper}>
    <Card padding="lg" className={styles.card}>
      <p className={styles.title}>Mesure d&apos;audience</p>
      <p className={styles.text}>
        CAPEO mesure la fréquentation de son site par ses propres moyens : pages vues, temps passé, clics. Aucune adresse IP
        n&apos;est conservée et aucune donnée n&apos;est transmise à un tiers. Rien n'est mesuré sans votre accord, que vous pouvez retirer ici à tout moment.
      </p>
      <Checkbox
        label="J'accepte la mesure de mes visites sur ce navigateur"
        value={accepted}
        onChange={(event) => setConsent(event.target.checked)}
      />
    </Card>
    </div>
  )
}
