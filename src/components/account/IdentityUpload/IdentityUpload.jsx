'use client'

import { useRef, useState } from 'react'
import Button from '@/components/ui/Button/Button'
import Checkbox from '@/components/ui/Checkbox/Checkbox'
import FormStatus from '@/components/auth/FormStatus/FormStatus'
import { IDENTITY_ACCEPT, submitIdentityDocuments, validateIdentityFiles } from '@/lib/identity/documents'
import { trackAction } from '@/lib/analytics/tracker'
import styles from './IdentityUpload.module.css'

/* Dépôt de la pièce d'identité, consultée par l'équipe puis supprimée dès la vérification */
export default function IdentityUpload({ userId, onSubmitted }) {
  const inputRef = useRef(null)
  const [files, setFiles] = useState([])
  const [consent, setConsent] = useState(false)
  const [state, setState] = useState({ pending: false, error: null })

  const submit = async () => {
    const problem = validateIdentityFiles(files) ?? (consent ? null : 'Cochez la case pour autoriser la vérification.')
    if (problem) {
      setState({ pending: false, error: problem })
      return
    }
    setState({ pending: true, error: null })
    try {
      await submitIdentityDocuments(userId, files)
      trackAction('identity_submit')
      setFiles([])
      await onSubmitted()
      setState({ pending: false, error: null })
    } catch (error) {
      setState({ pending: false, error: error.message })
    }
  }

  return (
    <div className={styles.upload}>
      <input
        ref={inputRef}
        type="file"
        accept={IDENTITY_ACCEPT}
        multiple
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          setFiles(Array.from(event.target.files ?? []).slice(0, 2))
          event.target.value = ''
        }}
      />
      <Button size="sm" variant="glass" onClick={() => inputRef.current?.click()} disabled={state.pending}>
        {files.length ? 'Changer de fichiers' : 'Choisir ma pièce d’identité'}
      </Button>
      {files.length > 0 && (
        <ul className={styles.files}>
          {files.map((file) => <li key={file.name}>{file.name}</li>)}
        </ul>
      )}
      <p className={styles.hint}>Carte d&apos;identité, passeport ou titre de séjour : recto, et verso si besoin. Photo ou PDF, 10 Mo maximum.</p>
      <Checkbox
        label="J'autorise l'équipe CAPEO à consulter ce document pour vérifier mon identité. Il sera supprimé dès la vérification faite, et je serai prévenu par e-mail."
        value={consent}
        onChange={(event) => setConsent(event.target.checked)}
      />
      <FormStatus tone="error">{state.error}</FormStatus>
      <Button size="sm" onClick={submit} loading={state.pending}>Envoyer pour vérification</Button>
    </div>
  )
}
