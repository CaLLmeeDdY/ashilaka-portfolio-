-- Non-secret project offers. Only owners issue and retire offers.
create table public.studio_hosting_orders (
 id uuid primary key default gen_random_uuid(),
 slug text not null references public.studio_drafts(slug) on delete restrict,
 domain text not null check(char_length(domain) between 4 and 253),
 kes integer not null check(kes between 1 and 1000000),
 label text not null check(char_length(label) between 2 and 100),
 sandbox boolean not null,
 active boolean not null default true,
 created timestamptz not null default now()
);
create unique index studio_one_hosting_offer on public.studio_hosting_orders(slug) where active;
alter table public.studio_hosting_orders enable row level security;
revoke all on public.studio_hosting_orders from public,anon,authenticated;
grant select,insert(slug,domain,kes,label,sandbox),update(active) on public.studio_hosting_orders to authenticated;
create policy hosting_owner on public.studio_hosting_orders for all to authenticated
 using(exists(select 1 from public.studio_access where account=(select auth.uid())))
 with check(exists(select 1 from public.studio_access where account=(select auth.uid())));
create policy hosting_editor on public.studio_hosting_orders for select to authenticated
 using(active and netash_private.assigned(slug));
