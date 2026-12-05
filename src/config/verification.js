/* ============================================
   CAPEO — VÉRIFICATION DES MEMBRES
   'equipe' (défaut, lancement) : chaque profil est examiné à la main par l'équipe CAPEO depuis
   l'espace admin ; aucune pièce d'identité n'est demandée ni stockée par le site.
   'stripe' : vérification automatique de la pièce d'identité (et du selfie) par Stripe Identity.
   Dans les deux cas, la base considère vérifié un membre validé par l'équipe OU vérifié par Stripe.
   ============================================ */

export const IDENTITY_MODE = process.env.NEXT_PUBLIC_IDENTITY_MODE === 'stripe' ? 'stripe' : 'equipe'

export const isVerifiedMember = (profile) => profile?.kyc_status === 'verified' || profile?.review_status === 'approved'
