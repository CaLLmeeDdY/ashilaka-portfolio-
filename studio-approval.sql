-- Existing grants stay review-only. Only the owner can enable draft editing.
alter table public.studio_clients add column can_edit boolean not null default false;
grant insert(can_edit),update(can_edit) on public.studio_clients to authenticated;
create policy owner_change_role on public.studio_clients for update to authenticated
 using(exists(select 1 from public.studio_access)) with check(exists(select 1 from public.studio_access));
create or replace function netash_private.assigned(s text) returns boolean language sql stable security definer set search_path='' as $$
 select s<>'netash' and exists(select 1 from public.studio_clients c where c.account=auth.uid() and c.slug=s and c.can_edit)
$$;
revoke all on function netash_private.assigned(text) from public,anon;
grant execute on function netash_private.assigned(text) to authenticated;
create policy assigned_read on public.studio_drafts for select to authenticated using(netash_private.assigned(slug));
create policy assigned_edit on public.studio_drafts for update to authenticated using(netash_private.assigned(slug)) with check(netash_private.assigned(slug));
alter policy studio_read on storage.objects using(bucket_id='studio-photos' and (exists(select 1 from public.studio_access) or netash_private.assigned(split_part(name,'/',1))));
alter policy studio_upload on storage.objects with check(bucket_id='studio-photos' and name ~ '^[a-z0-9][a-z0-9-]{1,48}/[a-f0-9-]{36}[.]webp$' and (exists(select 1 from public.studio_access) or netash_private.assigned(split_part(name,'/',1))));
-- Clients may never change the main portfolio, live table, publication history or domain bindings.
create table public.studio_submissions(
 slug text primary key references public.studio_drafts(slug) on delete cascade,
 rev uuid not null, submitted timestamptz not null default now()
);
create table public.studio_domains(
 domain text primary key check(length(domain)<=253 and domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?[.])+[a-z]{2,63}$' and domain !~ '(^|[.])(netash[.]co[.]ke|vercel[.]app)$'),
 slug text not null references public.studio_drafts(slug) on delete cascade
);
create index studio_domain_site on public.studio_domains(slug);
alter table public.studio_domains enable row level security;
alter table public.studio_submissions enable row level security;
revoke all on public.studio_domains,public.studio_submissions from anon,public,authenticated;
grant select,insert,delete on public.studio_domains to authenticated;
grant select on public.studio_submissions to authenticated;
create policy manage_domains on public.studio_domains for all to authenticated using(exists(select 1 from public.studio_access)) with check(exists(select 1 from public.studio_access));
create policy owner_queue on public.studio_submissions for select to authenticated using(exists(select 1 from public.studio_access));
create function netash_private.domain_site(hostname text) returns text language sql stable security definer set search_path='' as $$
 select slug from public.studio_domains where domain=lower(hostname)
$$;
create function public.studio_domain_site(hostname text) returns text language sql stable security invoker set search_path='' as $$select netash_private.domain_site(hostname)$$;
revoke all on function netash_private.domain_site(text), public.studio_domain_site(text) from public;
grant execute on function netash_private.domain_site(text),public.studio_domain_site(text) to anon,authenticated;
create function netash_private.submit_draft(site text, expected uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not netash_private.assigned(site) then raise exception 'Editor required'; end if;
 perform 1 from public.studio_drafts where slug=site and rev=expected for update;
 if not found then raise exception 'Draft changed'; end if;
 insert into public.studio_submissions(slug,rev) values(site,expected)
 on conflict(slug) do update set rev=excluded.rev,submitted=now();
 return true;
end$$;
create function public.studio_submit(site text, expected uuid) returns boolean language sql security invoker set search_path='' as $$select netash_private.submit_draft(site,expected)$$;
create function netash_private.release_draft(site text, expected uuid, document jsonb) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.studio_access where account=auth.uid()) then raise exception 'Owner required'; end if;
 perform 1 from public.studio_drafts where slug=site and rev=expected for update;
 if not found then return false; end if;
 insert into public.studio_live(slug,body,rev) values(site,document,gen_random_uuid())
 on conflict(slug) do update set body=excluded.body,rev=excluded.rev;
 delete from public.studio_submissions where slug=site;
 return true;
end$$;
create function public.studio_release(site text,expected uuid,document jsonb) returns boolean language sql security invoker set search_path='' as $$select netash_private.release_draft(site,expected,document)$$;
revoke all on function netash_private.submit_draft(text,uuid),public.studio_submit(text,uuid),netash_private.release_draft(text,uuid,jsonb),public.studio_release(text,uuid,jsonb) from public,anon;
grant execute on function netash_private.submit_draft(text,uuid),public.studio_submit(text,uuid),netash_private.release_draft(text,uuid,jsonb),public.studio_release(text,uuid,jsonb) to authenticated;
-- A client must not be able to reuse a revision seen by the owner.
create function netash_private.editor_revision() returns trigger language plpgsql set search_path='' as $$
begin
 if netash_private.assigned(old.slug) then new.rev=gen_random_uuid(); end if;
 return new;
end$$;
revoke all on function netash_private.editor_revision() from public,anon,authenticated;
create trigger editor_revision before update on public.studio_drafts for each row execute function netash_private.editor_revision();
