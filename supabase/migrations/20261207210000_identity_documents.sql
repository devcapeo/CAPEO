-- ============================================
-- CAPEO — Vérification d'identité par l'équipe (lancement)
-- Le membre dépose sa pièce d'identité dans un espace privé ; seuls les admins peuvent la consulter.
-- Dès la décision (validé ou refusé), la pièce est supprimée et le membre en est informé par e-mail.
-- CAPEO ne conserve que la décision et sa date, jamais la pièce.
-- ============================================

alter table public.profiles
  add column identity_submitted_at timestamptz,
  add column identity_deleted_at timestamptz;

comment on column public.profiles.identity_submitted_at is 'Date de dépôt de la pièce d''identité en attente de vérification (null = aucune pièce conservée).';
comment on column public.profiles.identity_deleted_at is 'Date de suppression de la dernière pièce vérifiée.';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('identity-docs', 'identity-docs', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy "Pièces d'identité : un membre dépose dans son dossier"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'identity-docs' and split_part(name, '/', 1) = (select auth.uid())::text);

create policy "Pièces d'identité : lecture par l'équipe uniquement"
  on storage.objects for select to authenticated
  using (bucket_id = 'identity-docs' and (select public.is_admin()));

create policy "Pièces d'identité : suppression par l'équipe"
  on storage.objects for delete to authenticated
  using (bucket_id = 'identity-docs' and (select public.is_admin()));

/* Le membre signale qu'il a déposé sa pièce : son profil repasse en examen */
create function public.submit_identity_documents()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Connexion requise.' using errcode = '42501';
  end if;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'identity-docs' and split_part(o.name, '/', 1) = (select auth.uid())::text
  ) then
    raise exception 'Aucune pièce reçue.';
  end if;
  update public.profiles
     set identity_submitted_at = now(),
         review_status = case when review_status = 'approved' then review_status else 'pending' end
   where id = (select auth.uid());
end;
$$;

revoke execute on function public.submit_identity_documents() from public, anon;
grant execute on function public.submit_identity_documents() to authenticated;

/* Décision de l'équipe : la pièce doit avoir été supprimée avant (vérifié ici), la date est tracée */
create or replace function public.admin_review_profile(p_user uuid, p_status public.review_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  if p_status <> 'pending' and exists (
    select 1 from storage.objects o
    where o.bucket_id = 'identity-docs' and split_part(o.name, '/', 1) = p_user::text
  ) then
    raise exception 'Supprimez d''abord la pièce d''identité du membre.';
  end if;

  update public.profiles
     set review_status = p_status,
         reviewed_at = now(),
         identity_deleted_at = case when identity_submitted_at is not null and p_status <> 'pending' then now() else identity_deleted_at end,
         identity_submitted_at = case when p_status <> 'pending' then null else identity_submitted_at end
   where id = p_user;
  if not found then
    raise exception 'Membre introuvable.';
  end if;
end;
$$;

-- La liste admin lit identity_submitted_at directement dans profiles (politique de lecture admin).
