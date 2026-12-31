begin;
create table netash_private.mail (
 ref text primary key references netash_private.attempts(ref),
 queued timestamptz not null default now(), sent timestamptz
);
create table netash_private.mail_preview(ref text primary key, message text not null);
alter table netash_private.mail enable row level security;
alter table netash_private.mail_preview enable row level security;
create function public.netash_receipt(receipt_ref text,amount bigint) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from netash_private.attempts where ref=$1 and minor=$2)
 then return false; end if;
 insert into netash_private.mail(ref) values($1) on conflict do nothing;
 return true;
end $$;
revoke all on function public.netash_receipt(text,bigint) from public,anon,authenticated;
grant execute on function public.netash_receipt(text,bigint) to service_role;
create function netash_private.drain() returns void language plpgsql set search_path='' as $$
begin
 with picked as (select ref from netash_private.mail where sent is null order by queued
 limit 25 for update skip locked), batch as (
 update netash_private.mail m set sent=now() from picked where picked.ref=m.ref returning m.ref)
 insert into netash_private.mail_preview select ref,'Sandbox payment confirmed for '||ref from batch;
 delete from netash_private.buckets where slot < floor(extract(epoch from now())/60)-1440;
end $$;
revoke all on function netash_private.drain() from public,anon,authenticated;
create index if not exists netash_submission_page on public.studio_submissions(submitted desc,slug);
create index if not exists netash_history_page on public.studio_history(slug,saved desc,rev desc);
commit;
