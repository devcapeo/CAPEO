'use client'

import { useState } from 'react'
import { cx } from '@/lib/cx'
import styles from './AssetGallery.module.css'

/* Galerie de la fiche : grande photo + vignettes ; la première photo est la couverture */
export default function AssetGallery({ photos, title }) {
  const [index, setIndex] = useState(0)
  const current = photos.at(index) ?? photos[0]

  return (
    <div className={styles.gallery}>
      <div className={styles.main}>
        <img src={current} alt={`${title} — photo ${index + 1} sur ${photos.length}`} className={styles.image} decoding="async" />
        {photos.length > 1 && (
          <>
            <button type="button" className={cx(styles.nav, styles.prev)} onClick={() => setIndex((i) => (i - 1 + photos.length) % photos.length)} aria-label="Photo précédente">‹</button>
            <button type="button" className={cx(styles.nav, styles.next)} onClick={() => setIndex((i) => (i + 1) % photos.length)} aria-label="Photo suivante">›</button>
            <span className={styles.counter}>{index + 1} / {photos.length}</span>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className={styles.thumbs}>
          {photos.map((photo, i) => (
            <button
              key={photo}
              type="button"
              className={cx(styles.thumb, i === index && styles.active)}
              onClick={() => setIndex(i)}
              aria-label={`Afficher la photo ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
            >
              <img src={photo} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
