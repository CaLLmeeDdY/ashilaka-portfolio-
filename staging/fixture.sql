-- Disposable PostgreSQL container only
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated;
create table public.studio_access(account uuid primary key);
grant select on public.studio_access to authenticated;
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
insert into studio_access select id from auth.users limit 1;

create table public.studio_submissions(slug text primary key,rev uuid,submitted timestamptz);
create table public.studio_history(slug text,saved timestamptz,rev uuid);
