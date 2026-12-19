-- Run after studio.sql. Client memberships are independent of owner access.
create schema if not exists netash_private;
revoke all on schema netash_private from public, anon;
grant usage on schema netash_private to authenticated;

create table public.studio_clients(
  slug text not null references public.studio_drafts(slug) on delete cascade check(slug <> 'netash'),
  email text not null check(email=lower(btrim(email)) and length(email) between 5 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
  account uuid references auth.users(id) on delete cascade,
  created timestamptz not null default now(),
  primary key(slug,email),
  unique(account,slug)
);
alter table public.studio_clients enable row level security;
revoke all on public.studio_clients from public,anon,authenticated;
grant select,delete,insert(slug,email) on public.studio_clients to authenticated;
create policy manage_clients on public.studio_clients for all to authenticated
 using(exists(select 1 from public.studio_access))
 with check(exists(select 1 from public.studio_access) and account is null);
create policy my_membership on public.studio_clients for select to authenticated
 using(account=(select auth.uid()));

-- Only a verified mailbox can claim pending access. Subsequent access follows its user UUID.
create function netash_private.claim_sites() returns void language sql security definer set search_path='' as $$
 update public.studio_clients c set account=u.id
 from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null
 and not u.is_anonymous and u.deleted_at is null and c.account is null
 and c.email=lower(u.email) and not exists(select 1 from public.studio_clients m where m.slug=c.slug and m.account=u.id)
$$;
create function public.studio_claim() returns void language sql security invoker set search_path='' as $$
 select netash_private.claim_sites()
$$;
revoke all on function netash_private.claim_sites(),public.studio_claim() from public,anon;
grant execute on function netash_private.claim_sites(),public.studio_claim() to authenticated;
create function netash_private.assigned(s text) returns boolean language sql stable security invoker set search_path='' as $$
 select s<>'netash' and exists(select 1 from public.studio_clients c where c.account=(select auth.uid()) and c.slug=s)
$$;
revoke all on function netash_private.assigned(text) from public,anon;
grant execute on function netash_private.assigned(text) to authenticated;

create policy client_drafts on public.studio_drafts for select to authenticated using(netash_private.assigned(slug));
create policy client_edit on public.studio_drafts for update to authenticated using(netash_private.assigned(slug)) with check(netash_private.assigned(slug));
create policy client_versions on public.studio_history for select to authenticated using(netash_private.assigned(slug));
create policy client_live on public.studio_live for select to authenticated using(netash_private.assigned(slug));
create policy client_publish on public.studio_live for insert to authenticated with check(netash_private.assigned(slug));
create policy client_republish on public.studio_live for update to authenticated using(netash_private.assigned(slug)) with check(netash_private.assigned(slug));
create policy client_unpublish on public.studio_live for delete to authenticated using(netash_private.assigned(slug));
create function netash_private.keep_slug() returns trigger language plpgsql set search_path='' as $$
begin
 if new.slug<>old.slug then raise exception 'Site addresses cannot be reassigned'; end if;
 return new;
end $$;
revoke all on function netash_private.keep_slug() from public,anon,authenticated;
create trigger keep_draft_slug before update on public.studio_drafts for each row execute function netash_private.keep_slug();
create trigger keep_live_slug before update on public.studio_live for each row execute function netash_private.keep_slug();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('studio-photos','studio-photos',false,1572864,array['image/webp']);
create policy studio_read on storage.objects for select to authenticated using(
 bucket_id='studio-photos' and (exists(select 1 from public.studio_access) or netash_private.assigned(split_part(name,'/',1))));
create policy studio_upload on storage.objects for insert to authenticated with check(
 bucket_id='studio-photos' and name ~ '^[a-z0-9][a-z0-9-]{1,48}/[a-f0-9-]{36}[.]webp$'
 and (exists(select 1 from public.studio_access) or netash_private.assigned(split_part(name,'/',1))));
-- Never overwrite photos. Visitors can read only references in the matching public site.
create policy studio_public_photo on storage.objects for select to anon using(
 bucket_id='studio-photos' and exists(select 1 from public.studio_live l
 where l.slug=split_part(name,'/',1) and strpos(l.body::text,'"/api/media?photo='||name||'"')>0));
create policy studio_remove on storage.objects for delete to authenticated using(
 bucket_id='studio-photos' and (exists(select 1 from public.studio_access) or netash_private.assigned(split_part(name,'/',1)))
 and not exists(select 1 from public.studio_drafts d where d.slug=split_part(name,'/',1) and strpos(d.body::text,name)>0)
 and not exists(select 1 from public.studio_live l where l.slug=split_part(name,'/',1) and strpos(l.body::text,name)>0)
 and not exists(select 1 from public.studio_history h where h.slug=split_part(name,'/',1) and strpos(h.body::text,name)>0)
);
