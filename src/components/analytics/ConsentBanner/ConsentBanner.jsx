'use client'

import Link from 'next/link'
import Button from '@/components/ui/Button/Button'
import { useConsentBanner } from './consentBanner.logic'
import styles from './ConsentBanner.module.css'

/* Demande d'accord pour la mesure d'audience : refuser est aussi simple qu'accepter */
export default function ConsentBanner() {
  const { visible, accept, refuse } = useConsentBanner()
  if (!visible) return null

  return (
    <section className={styles.banner} aria-label="Mesure d'audience" data-no-track>
      <p className={styles.text}>
        Acceptez-vous que CAPEO mesure vos visites pour améliorer le site ? Elles sont rattachées à votre compte si
        vous êtes connecté. Ni adresse IP conservée, ni publicité. <Link href="/confidentialite" className={styles.link}>En savoir plus</Link>
      </p>
      <div className={styles.actions}>
        <Button variant="glass" size="sm" onClick={refuse}>Refuser</Button>
        <Button variant="glass" size="sm" onClick={accept}>Accepter</Button>
      </div>
    </section>
  )
}
