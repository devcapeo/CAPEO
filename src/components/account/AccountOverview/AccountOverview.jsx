'use client'

import Link from 'next/link'
import Badge from '@/components/ui/Badge/Badge'
import Button from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import Spinner from '@/components/ui/Spinner/Spinner'
import SectionHeading from '@/components/common/SectionHeading/SectionHeading'
import FormStatus from '@/components/auth/FormStatus/FormStatus'
import { IDENTITY_MODE } from '@/config/verification'
import IdentityUpload from '@/components/account/IdentityUpload/IdentityUpload'
import { formatDate } from '@/lib/format'
import { KYC_LABELS, LISTING_STATUS, REVIEW_LABELS, useAccount } from './accountOverview.logic'
import styles from './AccountOverview.module.css'

export default function AccountOverview() {
  const { status, user, profile, listings, favoritesCount, rooms, verification, startVerification, signOut, refreshProfile } = useAccount()

  if (status !== 'authenticated') {
    return (
      <div className={styles.loading}>
        <Spinner />
      </div>
    )
  }

  const kycStatus = profile?.kyc_status ?? 'not_started'
  const kyc = KYC_LABELS[kycStatus]
  const canVerify = kycStatus === 'not_started' || kycStatus === 'rejected'
  const reviewStatus = profile?.review_status ?? 'pending'
  const waitingReview = reviewStatus === 'pending' && Boolean(profile?.identity_submitted_at)
  const review = waitingReview
    ? { tone: 'cobalt', label: 'En vérification', text: `Pièce reçue le ${formatDate(profile.identity_submitted_at)}. Notre équipe la contrôle sous 48 heures et la supprime dès la vérification faite ; vous serez prévenu par e-mail.` }
    : REVIEW_LABELS[reviewStatus]
  const canSendIdentity = IDENTITY_MODE === 'equipe' && !waitingReview && reviewStatus !== 'approved'

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <SectionHeading as="h1" eyebrow="Mon espace" title="Bonjour" accent={profile?.first_name ? `${profile.first_name}.` : '.'} />
        <Button variant="ghost" size="sm" onClick={signOut}>Se déconnecter</Button>
      </div>

      <div className={styles.grid}>
        {IDENTITY_MODE === 'stripe' && (
        <Card padding="lg" accent className={styles.card}>
          <div className={styles.cardHead}>
            <p className={styles.cardTitle}>Vérification d&apos;identité</p>
            <Badge tone={kyc.tone} dot>{kyc.label}</Badge>
          </div>
          <p className={styles.text}>{kyc.text}</p>
          {canVerify && (
            <Button size="sm" onClick={startVerification} loading={verification.status === 'loading'}>
              {kycStatus === 'rejected' ? 'Recommencer la vérification' : 'Vérifier mon identité'}
            </Button>
          )}
          {verification.status === 'error' && <FormStatus tone="error">{verification.message}</FormStatus>}
        </Card>
        )}

        <Card padding="lg" accent={IDENTITY_MODE === 'equipe'} className={styles.card}>
          <div className={styles.cardHead}>
            <p className={styles.cardTitle}>{IDENTITY_MODE === 'equipe' ? 'Vérification par l’équipe' : 'Examen du profil'}</p>
            <Badge tone={review.tone} dot>{review.label}</Badge>
          </div>
          <p className={styles.text}>{review.text}</p>
          {reviewStatus === 'approved' && profile?.identity_deleted_at && (
            <p className={styles.text}>Votre pièce d&apos;identité a été supprimée le {formatDate(profile.identity_deleted_at)}.</p>
          )}
          {canSendIdentity && <IdentityUpload userId={user.id} onSubmitted={refreshProfile} />}
        </Card>

        <Card padding="lg" className={styles.card}>
          <p className={styles.cardTitle}>Mes favoris</p>
          <p className={styles.count}>{favoritesCount ?? '—'}</p>
          <Button href="/actifs" variant="glass" size="sm">Explorer les actifs</Button>
        </Card>
      </div>

      <Card padding="lg" className={styles.details}>
        <div className={styles.cardHead}>
          <p className={styles.cardTitle}>Mes Business Rooms</p>
        </div>
        {rooms === null && <Spinner size="sm" />}
        {rooms?.length === 0 && (
          <p className={styles.text}>
            Aucune Business Room pour l&apos;instant. Depuis une fiche d&apos;actif, demandez l&apos;accès pour échanger avec le vendeur.
          </p>
        )}
        {rooms?.length > 0 && (
          <ul className={styles.listings}>
            {rooms.map((room) => (
              <li key={room.asset_id} className={styles.listing}>
                <div>
                  <Link href={`/business-room/${room.slug}`} className={styles.listingTitle}>{room.title}</Link>
                  <p className={styles.listingMeta}>
                    {room.city} · {room.is_seller ? 'Votre annonce' : 'Acquéreur'}
                  </p>
                </div>
                {room.is_seller ? (
                  room.pending_requests > 0 && <Badge tone="gold" dot>{room.pending_requests} demande{room.pending_requests > 1 ? 's' : ''}</Badge>
                ) : (
                  <Badge tone={room.status === 'active' ? 'success' : 'cobalt'} dot>
                    {room.status === 'active' ? 'Admis' : 'En attente'}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card padding="lg" className={styles.details}>
        <div className={styles.cardHead}>
          <p className={styles.cardTitle}>Mes annonces</p>
          <Button href="/deposer-un-actif" variant="glass" size="sm">Publier un actif</Button>
        </div>
        {listings === null && <Spinner size="sm" />}
        {listings?.length === 0 && <p className={styles.text}>Vous n&apos;avez pas encore d&apos;annonce.</p>}
        {listings?.length > 0 && (
          <ul className={styles.listings}>
            {listings.map((listing) => {
              const listingStatus = LISTING_STATUS[listing.status]
              return (
                <li key={listing.id} className={styles.listing}>
                  <div>
                    {listing.status === 'published' ? (
                      <Link href={`/actifs/${listing.slug}`} className={styles.listingTitle}>{listing.title}</Link>
                    ) : (
                      <p className={styles.listingTitle}>{listing.title}</p>
                    )}
                    <p className={styles.listingMeta}>
                      {listing.city}
                      {listing.status !== 'archived' && (
                        <>
                          {' · '}
                          <Link href={`/deposer-un-actif?annonce=${listing.id}`} className={styles.editLink}>Modifier</Link>
                        </>
                      )}
                    </p>
                    {listing.status === 'rejected' && listing.review_note && (
                      <p className={styles.listingMeta}>Motif : {listing.review_note}</p>
                    )}
                  </div>
                  <Badge tone={listingStatus.tone} dot>{listingStatus.label}</Badge>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Card padding="lg" className={styles.details}>
        <p className={styles.cardTitle}>Mes informations</p>
        <dl className={styles.list}>
          <div><dt>Nom</dt><dd>{[profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || '—'}</dd></div>
          <div><dt>Adresse e-mail</dt><dd>{user.email}</dd></div>
          <div><dt>Profil</dt><dd>{profile?.member_kind === 'professionnel' ? 'Professionnel' : 'Particulier'}</dd></div>
          {profile?.company_name && <div><dt>Société</dt><dd>{profile.company_name}</dd></div>}
        </dl>
      </Card>
    </div>
  )
}
