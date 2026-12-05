'use client'

import Button from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import Input from '@/components/ui/Input/Input'
import FormStatus from '@/components/auth/FormStatus/FormStatus'
import { useAdminLogin } from './adminLogin.logic'
import styles from './AdminLogin.module.css'

/* Écran de connexion de /admin, distinct de la connexion des membres */
export default function AdminLogin() {
  const login = useAdminLogin()

  return (
    <Card padding="lg" accent className={styles.card}>
      <p className={styles.brand}>
        CAPEO · Espace <em>admin</em>
      </p>
      <p className={styles.text}>Réservé à l&apos;équipe CAPEO.</p>

      <Button fullWidth onClick={login.signInWithGoogle} loading={login.pending === 'google'} disabled={Boolean(login.pending)}>
        Continuer avec Google
      </Button>

      <p className={styles.separator}>ou</p>

      <form className={styles.form} onSubmit={login.signInWithPassword} noValidate>
        <Input label="E-mail" type="email" autoComplete="email" {...login.bind('email')} />
        <Input label="Mot de passe" type="password" autoComplete="current-password" {...login.bind('password')} />
        <FormStatus tone="error">{login.error}</FormStatus>
        <Button type="submit" variant="glass" fullWidth loading={login.pending === 'password'} disabled={Boolean(login.pending)}>
          Se connecter
        </Button>
      </form>
    </Card>
  )
}
