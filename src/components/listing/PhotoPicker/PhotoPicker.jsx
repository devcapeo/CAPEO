'use client'

import { useRef } from 'react'
import { PHOTO_ACCEPT, PHOTO_LIMITS } from '@/lib/assets/photos'
import Button from '@/components/ui/Button/Button'
import styles from './PhotoPicker.module.css'

/* Choix des photos : la première est la couverture ; ajout, retrait, mise en couverture */
export default function PhotoPicker({ photos, onAdd, onRemove, onCover, error }) {
  const inputRef = useRef(null)
  const full = photos.length >= PHOTO_LIMITS.count

  return (
    <div className={styles.picker}>
      {photos.length > 0 && (
        <ul className={styles.grid}>
          {photos.map((photo, index) => (
            <li key={photo.key} className={styles.item}>
              <img src={photo.preview} alt={`Photo ${index + 1}`} className={styles.image} />
              {index === 0 && <span className={styles.cover}>Couverture</span>}
              <div className={styles.actions}>
                {index > 0 && (
                  <button type="button" className={styles.action} onClick={() => onCover(index)}>
                    En couverture
                  </button>
                )}
                <button type="button" className={styles.action} onClick={() => onRemove(index)} aria-label={`Retirer la photo ${index + 1}`}>
                  Retirer
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        className="visually-hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          onAdd(Array.from(event.target.files ?? []))
          event.target.value = ''
        }}
      />
      <div className={styles.foot}>
        <Button variant="glass" size="sm" onClick={() => inputRef.current?.click()} disabled={full}>
          {photos.length ? 'Ajouter des photos' : 'Choisir des photos'}
        </Button>
        <p className={styles.hint}>
          {photos.length} / {PHOTO_LIMITS.count} · JPG, PNG ou WebP. Les photos sont réduites automatiquement avant l&apos;envoi.
        </p>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </div>
  )
}
