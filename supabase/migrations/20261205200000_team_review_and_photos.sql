-- ============================================
-- CAPEO — Lancement : vérification par l'équipe et photos d'annonces
--
-- 1. Un membre est « vérifié » si son identité a été vérifiée par Stripe Identity
--    OU si son profil a été validé à la main par l'équipe CAPEO (examen humain).
--    Aucune pièce d'identité n'est stockée par CAPEO dans les deux cas.
-- 2. Photos d'annonce : chemins dans assets.photos, fichiers dans le bucket public
--    « asset-photos », rangés par vendeur (<user_id>/<fichier>).
-- ============================================

create or replace function public.is_verified_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (p.kyc_status = 'verified' or p.review_status = 'approved')
  );
$$;

alter table public.assets
  add column photos text[] not null default '{}'
  check (cardinality(photos) <= 12);

comment on column public.assets.photos is 'Chemins des photos dans le bucket asset-photos (<vendeur>/<fichier>), la première sert de couverture.';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('asset-photos', 'asset-photos', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Photos d'annonce : un membre dépose dans son dossier"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'asset-photos' and split_part(name, '/', 1) = (select auth.uid())::text);

create policy "Photos d'annonce : un membre retire les siennes"
  on storage.objects for delete to authenticated
  using (bucket_id = 'asset-photos' and split_part(name, '/', 1) = (select auth.uid())::text);

create policy "Photos d'annonce : un membre voit les siennes"
  on storage.objects for select to authenticated
  using (bucket_id = 'asset-photos' and split_part(name, '/', 1) = (select auth.uid())::text);
