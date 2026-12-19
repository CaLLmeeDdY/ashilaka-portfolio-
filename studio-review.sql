-- Remove previous client privileges even for old versions of the editor.
drop policy client_drafts on public.studio_drafts;
drop policy client_edit on public.studio_drafts;
drop policy client_versions on public.studio_history;
drop policy client_live on public.studio_live;
drop policy client_publish on public.studio_live;
drop policy client_republish on public.studio_live;
drop policy client_unpublish on public.studio_live;
-- Keep the anonymous photo policy for published pages only.
alter policy studio_read on storage.objects using(bucket_id='studio-photos' and exists(select 1 from public.studio_access));
alter policy studio_upload on storage.objects with check(bucket_id='studio-photos' and name ~ '^[a-z0-9][a-z0-9-]{1,48}/[a-f0-9-]{36}[.]webp$' and exists(select 1 from public.studio_access));
drop policy my_membership on public.studio_clients;
alter table public.studio_clients add column id uuid default gen_random_uuid() unique not null,
 add column client_name text not null default 'Client' check(length(client_name) between 1 and 100),
 add column review_key uuid unique, add column valid_until timestamptz;
grant insert(client_name) on public.studio_clients to authenticated;
create table public.studio_reviews(
 slug text primary key references public.studio_drafts(slug) on delete cascade check(slug <> 'netash'),
 project text not null check(length(project) between 1 and 120),
 body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text)<12582912),
 updated timestamptz not null default now());
create table public.studio_feedback(
 id uuid primary key default gen_random_uuid(), slug text not null references public.studio_drafts(slug) on delete cascade,
 client_name text not null, message text not null check(length(message) between 1 and 2000),
 member uuid references public.studio_clients(id) on delete set null,
 created timestamptz not null default now(), done boolean not null default false);
create index studio_notes on public.studio_feedback(slug,created desc);
create index studio_author on public.studio_feedback(member,created desc);
alter table public.studio_reviews enable row level security;
alter table public.studio_feedback enable row level security;
revoke all on public.studio_reviews,public.studio_feedback from anon,authenticated,public;
grant select,insert,update,delete on public.studio_reviews to authenticated;
grant select,update(done) on public.studio_feedback to authenticated;
create policy owner_reviews on public.studio_reviews for all to authenticated using(exists(select 1 from public.studio_access)) with check(exists(select 1 from public.studio_access));
create policy owner_feedback on public.studio_feedback for all to authenticated using(exists(select 1 from public.studio_access)) with check(exists(select 1 from public.studio_access));

create function netash_private.review_link(client_id uuid,enabled boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare k uuid;
begin
 if not exists(select 1 from public.studio_access where account=auth.uid()) then raise exception 'Owner only'; end if;
 update public.studio_clients set review_key=case when enabled then gen_random_uuid() end,
 valid_until=case when enabled then now()+interval '7 days' end where id=client_id returning review_key into k;
 if not found then raise exception 'Client not found'; end if;
 return k;
end$$;
create function public.studio_review_link(client_id uuid,enabled boolean) returns uuid language sql security invoker set search_path='' as $$select netash_private.review_link(client_id,enabled)$$;
revoke all on function netash_private.review_link(uuid,boolean),public.studio_review_link(uuid,boolean) from public,anon;
grant execute on function netash_private.review_link(uuid,boolean),public.studio_review_link(uuid,boolean) to authenticated;

-- This returns only an owner-approved snapshot or the viewer's project list.
create function netash_private.review_portal(ticket uuid,site text,note text) returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.studio_clients%rowtype;
begin
 if site is null and ticket is null then
  return coalesce((select jsonb_agg(jsonb_build_object('slug',r.slug,'project',r.project) order by r.project) from public.studio_clients m join public.studio_reviews r on r.slug=m.slug where m.account=auth.uid()),'[]'::jsonb);
 end if;
 select * into c from public.studio_clients m where
 (ticket is not null and m.review_key=ticket and m.valid_until>now()) or
 (ticket is null and m.slug=site and m.account=auth.uid()) limit 1;
 if not found or not exists(select 1 from public.studio_reviews where slug=c.slug) then raise exception 'No review access'; end if;
 if note is not null then
  if length(btrim(note)) not between 1 and 2000 or (select count(*) from public.studio_feedback where member=c.id and created>now()-interval '1 hour')>=30 then raise exception 'Invalid or too many requests'; end if;
  insert into public.studio_feedback(slug,member,client_name,message) values(c.slug,c.id,c.client_name,btrim(note));
  return '{"sent":true}'::jsonb;
 end if;
 return (select jsonb_build_object('slug',r.slug,'project',r.project,'body',r.body,'updated',r.updated) from public.studio_reviews r where r.slug=c.slug);
end$$;
create function public.studio_portal(ticket uuid default null,site text default null,note text default null) returns jsonb language sql security invoker set search_path='' as $$select netash_private.review_portal(ticket,site,note)$$;
revoke all on function netash_private.review_portal(uuid,text,text),public.studio_portal(uuid,text,text) from public;
grant usage on schema netash_private to anon;
grant execute on function netash_private.review_portal(uuid,text,text),public.studio_portal(uuid,text,text) to anon,authenticated;
alter policy studio_remove on storage.objects using(
 bucket_id='studio-photos' and (exists(select 1 from public.studio_access))
 and not exists(select 1 from public.studio_drafts d where d.slug=split_part(name,'/',1) and strpos(d.body::text,name)>0)
 and not exists(select 1 from public.studio_live l where l.slug=split_part(name,'/',1) and strpos(l.body::text,name)>0)
 and not exists(select 1 from public.studio_history h where h.slug=split_part(name,'/',1) and strpos(h.body::text,name)>0)
);
