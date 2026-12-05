'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { trackAction } from '@/lib/analytics/tracker'
import { getBrowserClient } from '@/lib/supabase/browserClient'
import { authErrorMessage } from '@/lib/auth/errors'
import { emptyFigure, fromAssetRow, INITIAL_LISTING, LIMITS, toAssetRow, validateListing } from '@/lib/assets/listingForm'
import { buildPhotoPath, PHOTO_BUCKET, PHOTO_LIMITS, photoUrl, preparePhoto } from '@/lib/assets/photos'
import { useToast } from '@/components/ui/Toast/toast.logic'

let photoKey = 0
const nextKey = () => `photo-${(photoKey += 1)}`

/**
 * Dépôt et modification d'annonce : état du formulaire, chiffres clés, photos, enregistrement.
 * Les règles d'accès de la base garantissent qu'un vendeur ne crée ou ne modifie que ses annonces,
 * en brouillon ou « en examen » : une annonce publiée et modifiée repasse en examen.
 */
export function useListingForm(editId) {
  const router = useRouter()
  const { notify } = useToast()
  const [values, setValues] = useState(INITIAL_LISTING)
  const [errors, setErrors] = useState({})
  const [pending, setPending] = useState(null)
  const [serverError, setServerError] = useState(null)
  const [photos, setPhotos] = useState([])
  const [photoError, setPhotoError] = useState(null)
  const [existing, setExisting] = useState(null)
  const [loading, setLoading] = useState(Boolean(editId))
  const savedPaths = useRef([])

  /* Modification : chargement de l'annonce du vendeur */
  useEffect(() => {
    if (!editId) return
    let active = true
    getBrowserClient()
      .from('assets')
      .select('*')
      .eq('id', editId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error || !data) {
          setServerError("Annonce introuvable, ou vous n'en êtes pas le vendeur.")
        } else {
          setExisting(data)
          setValues(fromAssetRow(data))
          savedPaths.current = data.photos ?? []
          setPhotos((data.photos ?? []).map((path) => ({ key: nextKey(), path, preview: photoUrl(path) })))
        }
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [editId])

  /* Libère les aperçus locaux en quittant le formulaire */
  const photosRef = useRef(photos)
  photosRef.current = photos
  useEffect(() => () => photosRef.current.forEach((photo) => photo.file && URL.revokeObjectURL(photo.preview)), [])

  const setField = useCallback((name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined, vocabulary: undefined }))
  }, [])

  const bind = useCallback(
    (name) => ({
      name,
      value: values[name],
      error: errors[name],
      onChange: (event) => setField(name, event.target.type === 'checkbox' ? event.target.checked : event.target.value),
    }),
    [values, errors, setField]
  )

  const setFigure = useCallback((index, name, value) => {
    setValues((current) => ({
      ...current,
      figures: current.figures.map((figure, i) => (i === index ? { ...figure, [name]: value } : figure)),
    }))
    setErrors((current) => ({ ...current, figures: undefined, vocabulary: undefined }))
  }, [])

  const addFigure = useCallback(() => {
    setValues((current) =>
      current.figures.length >= LIMITS.figures ? current : { ...current, figures: [...current.figures, emptyFigure()] }
    )
  }, [])

  const removeFigure = useCallback((index) => {
    setValues((current) => ({ ...current, figures: current.figures.filter((_, i) => i !== index) }))
  }, [])

  /* ---------- Photos ---------- */
  const addPhotos = useCallback((files) => {
    setPhotoError(null)
    setPhotos((current) => {
      const room = PHOTO_LIMITS.count - current.length
      if (files.length > room) setPhotoError(`${PHOTO_LIMITS.count} photos au maximum.`)
      const added = files
        .slice(0, Math.max(room, 0))
        .filter((file) => file.type.startsWith('image/') || /\.(heic|heif)$/i.test(file.name))
        .map((file) => ({ key: nextKey(), file, preview: URL.createObjectURL(file) }))
      return [...current, ...added]
    })
  }, [])

  const removePhoto = useCallback((index) => {
    setPhotos((current) => current.filter((_, i) => i !== index))
  }, [])

  const coverPhoto = useCallback((index) => {
    setPhotos((current) => [current[index], ...current.filter((_, i) => i !== index)])
  }, [])

  /* Envoie les nouvelles photos, renvoie la liste ordonnée des chemins */
  const uploadPhotos = useCallback(async () => {
    const supabase = getBrowserClient()
    const { data } = await supabase.auth.getUser()
    const userId = data.user?.id
    if (!userId) throw new Error('Session expirée : reconnectez-vous.')

    const paths = []
    for (const photo of photos) {
      if (photo.path) {
        paths.push(photo.path)
        continue
      }
      const blob = await preparePhoto(photo.file)
      const path = buildPhotoPath(userId)
      const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: 'image/webp', upsert: false })
      if (error) throw new Error(`Une photo n'a pas pu être envoyée (${photo.file.name}).`)
      photo.path = path
      paths.push(path)
    }
    return paths
  }, [photos])

  const save = useCallback(
    async (submitting) => {
      const nextErrors = validateListing(values, { submitting })
      setErrors(nextErrors)
      setServerError(null)
      if (Object.keys(nextErrors).length > 0) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }

      setPending(submitting ? 'submit' : 'draft')
      try {
        const paths = await uploadPhotos()
        const row = { ...toAssetRow(values, { submitting }), photos: paths }
        const supabase = getBrowserClient()
        let error
        if (existing) {
          const { slug: _slug, ...changes } = row
          ;({ error } = await supabase.from('assets').update(changes).eq('id', existing.id))
        } else {
          ;({ error } = await supabase.from('assets').insert(row).select('id').single())
        }
        if (error) throw error

        /* Photos retirées : supprimées du stockage */
        const removed = savedPaths.current.filter((path) => !paths.includes(path))
        if (removed.length) await supabase.storage.from(PHOTO_BUCKET).remove(removed)

        trackAction(submitting ? 'listing_submit' : 'listing_draft', { label: values.family, props: { edit: Boolean(existing), photos: paths.length } })
        notify(
          submitting
            ? { title: existing ? 'Annonce mise à jour' : 'Annonce soumise', message: 'Notre équipe va l’examiner avant publication.', tone: 'success' }
            : { title: 'Brouillon enregistré', message: 'Vous le retrouverez dans votre espace.', tone: 'gold' }
        )
        router.push('/espace')
      } catch (error) {
        setServerError(error?.code ? authErrorMessage(error) : error?.message ?? 'Enregistrement impossible.')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } finally {
        setPending(null)
      }
    },
    [values, existing, uploadPhotos, notify, router]
  )

  return {
    values,
    errors,
    pending,
    serverError,
    loading,
    existing,
    photos,
    photoError,
    bind,
    setField,
    setFigure,
    addFigure,
    removeFigure,
    addPhotos,
    removePhoto,
    coverPhoto,
    save,
  }
}
