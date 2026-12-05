/* ============================================
   CAPEO — PHOTOS D'ANNONCE (fonctions pures + préparation navigateur)
   Fichiers dans le bucket public « asset-photos », rangés par vendeur : <user_id>/<uuid>.webp
   ============================================ */

import { SUPABASE_URL } from '@/config/supabase'

export const PHOTO_BUCKET = 'asset-photos'
export const PHOTO_LIMITS = { count: 12, inputBytes: 25 * 1024 * 1024, maxSide: 1920, quality: 0.84 }
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif'

export const photoUrl = (path) => `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`

export const buildPhotoPath = (userId) => `${userId}/${crypto.randomUUID()}.webp`

/* Réduit la photo (côté le plus long 1920 px) et la convertit en WebP : téléversement rapide, pages légères */
export async function preparePhoto(file) {
  if (file.size > PHOTO_LIMITS.inputBytes) throw new Error('Photo trop lourde (25 Mo maximum).')
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Format non pris en charge : utilisez une photo JPG, PNG ou WebP.')
  })
  const scale = Math.min(1, PHOTO_LIMITS.maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', PHOTO_LIMITS.quality))
  if (!blob) throw new Error('La photo n’a pas pu être préparée.')
  return blob
}
