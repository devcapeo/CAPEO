/* ============================================
   CAPEO — ACCÈS AU CATALOGUE D'ACTIFS
   Point d'entrée unique pour lire les annonces.

   Source choisie par la variable CATALOG_SOURCE :
   - 'mixte' (défaut) : annonces publiées de la base, puis annonces d'exemple marquées « Démo » ;
   - 'supabase'       : annonces publiées de la base uniquement (lancement public) ;
   - 'demo'           : annonces d'exemple uniquement.
   Les pages sont régénérées à chaque décision de modération et au plus tard toutes les 5 minutes.
   ============================================ */

import { DEMO_ASSETS, IS_DEMO_CATALOG } from '@/data/demoAssets'
import { getPublicClient } from '@/lib/supabase/publicClient'
import { sortAssets } from './filters'
import { mapAssetRow, PUBLIC_ASSET_COLUMNS } from './mapper'

const SOURCE = ['supabase', 'demo'].includes(process.env.CATALOG_SOURCE) ? process.env.CATALOG_SOURCE : 'mixte'

/* Le catalogue contient-il des annonces d'exemple (bandeau, non-indexation) ? */
export const isDemoCatalog = SOURCE !== 'supabase' && IS_DEMO_CATALOG
/* Les fiches des annonces réelles existent-elles (liens depuis la Business Room) ? */
export const hasRealListings = SOURCE !== 'demo'

const DEMO = DEMO_ASSETS.map((asset) => ({ ...asset, isDemo: true, photos: [] }))

async function loadRealAssets() {
  const { data, error } = await getPublicClient()
    .from('assets')
    .select(PUBLIC_ASSET_COLUMNS)
    .eq('status', 'published')
    .order('featured', { ascending: false })
    .order('published_at', { ascending: false })

  if (error) {
    /* Base injoignable (build hors ligne, pause) : le catalogue reste servi, sans les annonces réelles */
    console.error(`[CAPEO catalogue] Lecture des annonces impossible : ${error.message}`)
    return []
  }
  return data.map(mapAssetRow)
}

async function loadAssets() {
  if (SOURCE === 'demo') return DEMO
  const real = await loadRealAssets().catch(() => [])
  return SOURCE === 'supabase' ? real : [...real, ...DEMO.filter((demo) => !real.some((asset) => asset.slug === demo.slug))]
}

export async function getAssets({ family } = {}) {
  const assets = await loadAssets()
  return sortAssets(family ? assets.filter((asset) => asset.family === family) : assets)
}

export async function getAssetBySlug(slug) {
  const assets = await loadAssets()
  return assets.find((asset) => asset.slug === slug) ?? null
}

export async function getAssetSlugs() {
  const assets = await loadAssets()
  return assets.map((asset) => asset.slug)
}

/* Actifs proches : même famille, même type d'abord, hors l'actif courant. */
export async function getRelatedAssets(asset, limit = 3) {
  const assets = await loadAssets()
  return sortAssets(assets.filter((other) => other.id !== asset.id && other.family === asset.family))
    .sort((a, b) => Number(b.type === asset.type) - Number(a.type === asset.type))
    .slice(0, limit)
}
