/* ============================================
   CAPEO — PIÈCE D'IDENTITÉ POUR LA VÉRIFICATION PAR L'ÉQUIPE
   Dossier privé « identity-docs/<user_id>/ » : le membre dépose, seuls les admins lisent et suppriment.
   La pièce est supprimée dès la décision de l'équipe ; seule la décision est conservée.
   ============================================ */

import { getBrowserClient } from '@/lib/supabase/browserClient'

export const IDENTITY_BUCKET = 'identity-docs'
export const IDENTITY_LIMITS = { files: 2, bytes: 10 * 1024 * 1024 }
export const IDENTITY_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }
export const IDENTITY_ACCEPT = Object.keys(IDENTITY_TYPES).join(',')

export function validateIdentityFiles(files) {
  if (!files.length) return 'Ajoutez votre pièce d’identité (recto, et verso si besoin).'
  if (files.length > IDENTITY_LIMITS.files) return `${IDENTITY_LIMITS.files} fichiers au maximum (recto et verso).`
  if (files.some((file) => !IDENTITY_TYPES[file.type])) return 'Formats acceptés : photo JPG, PNG, WebP ou PDF.'
  if (files.some((file) => file.size > IDENTITY_LIMITS.bytes)) return 'Fichier trop lourd (10 Mo maximum).'
  return null
}

/* Membre : dépôt des fichiers puis signalement à l'équipe */
export async function submitIdentityDocuments(userId, files) {
  const supabase = getBrowserClient()
  for (const file of files) {
    const path = `${userId}/${crypto.randomUUID()}.${IDENTITY_TYPES[file.type]}`
    const { error } = await supabase.storage.from(IDENTITY_BUCKET).upload(path, file, { contentType: file.type, upsert: false })
    if (error) throw new Error('Le fichier n’a pas pu être envoyé. Réessayez.')
  }
  const { error } = await supabase.rpc('submit_identity_documents')
  if (error) throw new Error('L’envoi n’a pas pu être confirmé. Réessayez.')
}

/* Admin : liste des pièces d'un membre */
export async function listIdentityDocuments(userId) {
  const { data, error } = await getBrowserClient().storage.from(IDENTITY_BUCKET).list(userId, { limit: 10 })
  if (error) throw error
  return (data ?? []).filter((file) => file.name && !file.name.startsWith('.')).map((file) => ({ ...file, path: `${userId}/${file.name}` }))
}

/* Admin : lien d'ouverture valable 60 secondes */
export async function identityDocumentUrl(path) {
  const { data, error } = await getBrowserClient().storage.from(IDENTITY_BUCKET).createSignedUrl(path, 60)
  if (error) throw error
  return data.signedUrl
}

/* Admin : suppression définitive des pièces d'un membre */
export async function deleteIdentityDocuments(userId) {
  const files = await listIdentityDocuments(userId)
  if (!files.length) return 0
  const { error } = await getBrowserClient().storage.from(IDENTITY_BUCKET).remove(files.map((file) => file.path))
  if (error) throw new Error('La pièce n’a pas pu être supprimée : la décision n’est pas enregistrée.')
  return files.length
}
