create table public.studio_access (
 account uuid primary key references auth.users(id) on delete cascade
);
alter table public.studio_access enable row level security;
revoke all on public.studio_access from anon,authenticated,public;
grant select on public.studio_access to authenticated;
create policy self on public.studio_access for select to authenticated using(account=(select auth.uid()));
create table public.studio_drafts (
 slug text primary key check(slug ~ '^[a-z0-9][a-z0-9-]{1,48}$'),
 body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text)<2500000),
 rev uuid not null default gen_random_uuid()
);
create table public.studio_live (like public.studio_drafts including all);
create table public.studio_history (
 slug text not null, rev uuid primary key default gen_random_uuid(),
 body jsonb not null, saved timestamptz not null default now()
);
do $$
declare t text;
begin
 foreach t in array array['studio_drafts','studio_live','studio_history'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated,public',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy owner_only on public.%I for all to authenticated using (exists(select 1 from public.studio_access where account=(select auth.uid()))) with check (exists(select 1 from public.studio_access where account=(select auth.uid())))',t);
 end loop;
end $$;
grant select on public.studio_live to anon;
create policy published on public.studio_live for select to anon using(true);
create function public.studio_snapshot() returns trigger language plpgsql set search_path='' as $$
begin
 insert into public.studio_history(slug,body) values(new.slug,new.body);
 delete from public.studio_history where rev in (select rev from public.studio_history where slug=new.slug order by saved desc offset 15);
 return new;
end $$;
revoke execute on function public.studio_snapshot() from public,anon,authenticated;
create trigger studio_record after insert or update on public.studio_live for each row execute function public.studio_snapshot();
