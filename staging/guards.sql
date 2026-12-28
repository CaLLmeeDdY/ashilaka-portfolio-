begin;
create schema if not exists netash_private;
revoke all on schema netash_private from public,anon,authenticated;
create table netash_private.attempts (
 ref text primary key check(ref ~ '^[a-zA-Z0-9-]{8,120}$'),
 minor bigint not null check(minor>0), started timestamptz not null default now()
);
create table netash_private.buckets (
 digest text primary key check(length(digest)=64), slot bigint not null, hits integer not null
);
alter table netash_private.attempts enable row level security;
alter table netash_private.buckets enable row level security;
create function public.netash_reserve(ref text,minor bigint) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 insert into netash_private.attempts(ref,minor) values ($1,$2) on conflict do nothing;
 return found;
end $$;
create function public.netash_limit(bucket text,cap integer) returns boolean
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 insert into netash_private.buckets as b values ($1,floor(extract(epoch from now())/60)::bigint,1)
 on conflict(digest) do update set slot=excluded.slot,
 hits=case when b.slot=excluded.slot then least(b.hits+1,10000) else 1 end returning hits into n;
 return n <= $2;
end $$;
revoke all on function public.netash_limit(text,integer), public.netash_reserve(text,bigint) from public,anon,authenticated;
grant execute on function public.netash_limit(text,integer), public.netash_reserve(text,bigint) to service_role;
commit;
