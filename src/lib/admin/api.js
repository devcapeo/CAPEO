/* ============================================
   CAPEO ADMIN — ACCÈS AUX DONNÉES (navigateur)
   Chaque fonction de la base vérifie le rôle admin : rien n'est lisible sans lui.
   ============================================ */

import { getBrowserClient } from '@/lib/supabase/browserClient'
import { deleteIdentityDocuments } from '@/lib/identity/documents'

const supabase = () => getBrowserClient()

function unwrap({ data, error }) {
  if (error) throw error
  return data
}

const rpc = async (name, params) => unwrap(await supabase().rpc(name, params))
const range = ({ from, to }) => ({ p_from: from, p_to: to })

export const fetchOverview = (period) => rpc('admin_overview', range(period))
export const fetchSeries = (period) => rpc('admin_timeseries', { ...range(period), p_bucket: period.bucket })
export const fetchBreakdown = (period, dimension, limit = 50) =>
  rpc('admin_breakdown', { ...range(period), p_dimension: dimension, p_limit: limit })
export const fetchPages = (period) => rpc('admin_pages', range(period))
export const fetchClicks = (period) => rpc('admin_clicks', range(period))
export const fetchActions = (period) => rpc('admin_actions', range(period))
export const fetchHeatmap = (period) => rpc('admin_heatmap', range(period))
export const fetchFunnel = (period) => rpc('admin_funnel', range(period))
export const fetchAssetStats = (period) => rpc('admin_asset_stats', range(period))
export const fetchLive = () => rpc('admin_live')
/* Membres + état de la pièce d'identité (lu dans profiles grâce à la politique de lecture admin) */
export async function fetchMembers() {
  const [members, identity] = await Promise.all([
    rpc('admin_members'),
    supabase().from('profiles').select('id, identity_submitted_at, identity_deleted_at').then(unwrap),
  ])
  const byId = new Map((identity ?? []).map((row) => [row.id, row]))
  return members
    .map((member) => ({ ...member, ...(byId.get(member.id) ?? {}) }))
    .sort((a, b) => (b.identity_submitted_at ? 1 : 0) - (a.identity_submitted_at ? 1 : 0))
}
export const fetchJourney = (userId) => rpc('admin_member_journey', { p_user: userId, p_limit: 800 })
export const fetchRooms = () => rpc('admin_rooms')
export const fetchListings = () => rpc('admin_listings')

export const fetchListingDetail = async (id) =>
  unwrap(await supabase().from('assets').select('*').eq('id', id).maybeSingle())

export const setRole = (userId, role) => rpc('admin_set_role', { p_user: userId, p_role: role })
export const featureAsset = (assetId, days) => rpc('admin_feature_asset', { p_asset: assetId, p_days: days })

async function authorizedPost(url, body) {
  const { data } = await supabase().auth.getSession()
  const token = data.session?.access_token
  if (!token) return null
  return fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null)
}

/* Décision de modération : statut en base, régénération du catalogue, e-mail au vendeur */
export async function reviewAsset(asset, action, note) {
  const status = await rpc('admin_review_asset', { p_asset: asset.id, p_action: action, p_note: note ?? null })
  await authorizedPost('/api/admin?action=revalidate', { slug: asset.slug })
  if (['publish', 'reject'].includes(action)) {
    await authorizedPost('/api/contact?action=listing-review', { assetId: asset.id })
  }
  return status
}

/*
 * Examen d'un profil. Avant toute décision, la pièce d'identité éventuelle est supprimée
 * (la base refuse la décision tant qu'elle existe) ; le membre est prévenu par e-mail.
 */
export async function reviewProfile(userId, status) {
  const deleted = status === 'pending' ? 0 : await deleteIdentityDocuments(userId)
  await rpc('admin_review_profile', { p_user: userId, p_status: status })
  if (status !== 'pending') await authorizedPost('/api/contact?action=member-review', { userId, documentDeleted: deleted > 0 })
}

export const revalidateCatalog = (slug) => authorizedPost('/api/admin?action=revalidate', { slug })
