-- Additive migration. No Studio publishing or account grants are changed.
create table public.studio_profiles (
 account uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text)<180000),
 rev uuid not null default gen_random_uuid()
);
create table public.studio_business (
 id uuid primary key default gen_random_uuid(),
 account uuid not null default auth.uid() references auth.users(id) on delete restrict,
 created timestamptz not null default now(),
 rev uuid not null default gen_random_uuid(),
 body jsonb not null check(jsonb_typeof(body)='object' and octet_length(body::text)<80000
   and body ?& array['name','currency','total','stage','payments']
   and body->>'currency' in ('KES','USD')
   and body->>'stage' in ('Enquiry','Quote','Invoice','Closed')
   and jsonb_typeof(body->'payments')='array'
   and (body->>'total')::bigint between 1 and 9999999999)
);
create index studio_business_by_owner on public.studio_business(account,created desc);
alter table public.studio_profiles enable row level security;
alter table public.studio_business enable row level security;
revoke all on public.studio_profiles,public.studio_business from public,anon,authenticated;
grant select,insert(body),update(body,rev) on public.studio_profiles,public.studio_business to authenticated;
create policy own_workspace_profile on public.studio_profiles for all to authenticated
 using(account=(select auth.uid())) with check(account=(select auth.uid()));
create policy private_business on public.studio_business for all to authenticated
 using(account=(select auth.uid()) and exists(select 1 from public.studio_access s where s.account=(select auth.uid())))
 with check(account=(select auth.uid()) and exists(select 1 from public.studio_access s where s.account=(select auth.uid())));
