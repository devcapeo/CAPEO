/* ============================================
   CAPEO — Filet de sécurité RGPD : une pièce d'identité non traitée est supprimée
   au plus tard 30 jours après son dépôt. Serveur uniquement (clé de service).
   ============================================ */

import 'server-only'

const BUCKET = 'identity-docs'
const MAX_AGE_MS = 30 * 24 * 3600 * 1000

export async function purgeOldIdentityDocuments(admin) {
  const { data: folders, error } = await admin.storage.from(BUCKET).list('', { limit: 1000 })
  if (error || !folders?.length) return 0

  let removed = 0
  for (const folder of folders) {
    const { data: files } = await admin.storage.from(BUCKET).list(folder.name, { limit: 20 })
    const expired = (files ?? []).filter((file) => file.created_at && Date.now() - new Date(file.created_at).getTime() > MAX_AGE_MS)
    if (!expired.length) continue
    const { error: removeError } = await admin.storage.from(BUCKET).remove(expired.map((file) => `${folder.name}/${file.name}`))
    if (removeError) continue
    removed += expired.length
    if (expired.length === files.length) {
      await admin.from('profiles').update({ identity_submitted_at: null, identity_deleted_at: new Date().toISOString() }).eq('id', folder.name)
    }
  }
  return removed
}
