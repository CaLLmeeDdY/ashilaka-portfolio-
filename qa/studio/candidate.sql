-- Staging only, after studio, clients, review, approval and history. Run as migration owner.
begin;
set local lock_timeout='4s';
alter table public.studio_access add column if not exists is_super boolean not null default false;
alter table public.studio_access alter column is_super set default false;
create table if not exists netash_private.security_events (
 occurred timestamptz not null default clock_timestamp(), actor uuid not null,
 operation text not null, subject uuid, site text, revision uuid, live_revision uuid
);
revoke all on netash_private.security_events from public,anon,authenticated;
revoke all on public.studio_access from public,anon,authenticated;
grant select on public.studio_access to authenticated;
alter table public.studio_access enable row level security;
-- Explicitly provision one verified approver. Empty table blocks all publication.
create table if not exists netash_private.publisher (
 singleton boolean primary key default true check(singleton),
 account uuid unique not null references public.studio_access(account) on delete cascade
);
revoke all on netash_private.publisher from public,anon,authenticated;
create or replace function netash_private.is_publisher() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from netash_private.publisher p join public.studio_access a using(account)
 join auth.users u on u.id=p.account where p.account=auth.uid() and a.is_super is true
 and u.is_anonymous is false and u.email_confirmed_at is not null and u.deleted_at is null
 and (u.banned_until is null or u.banned_until < now()))
$$;
revoke all on function netash_private.is_publisher() from public,anon,authenticated;
grant execute on function netash_private.is_publisher() to authenticated;
create or replace function netash_private.manage_admins(action_name text,target text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare member uuid;
begin
 perform 1 from public.studio_access a join auth.users u on a.account=u.id
 where a.account=auth.uid() and netash_private.is_publisher() and a.is_super and u.email_confirmed_at is not null
 and u.deleted_at is null and u.is_anonymous is false and (u.banned_until is null or u.banned_until<now()) for update of a;
 if not found then raise insufficient_privilege using message='Super admin required'; end if;
 if action_name='grant' then
  select u.id into strict member from auth.users u where lower(u.email)=lower(btrim(target))
   and u.email_confirmed_at is not null and u.deleted_at is null and u.is_anonymous is false
   and (u.banned_until is null or u.banned_until<now())
   and exists(select 1 from public.studio_clients c where c.account=u.id);
  insert into public.studio_access(account,is_super) values(member,false) on conflict do nothing;
  if found then insert into netash_private.security_events(actor,operation,subject) values(auth.uid(),'grant',member); end if;
 elsif action_name='remove' then
  delete from public.studio_access where account=target::uuid and is_super is false returning account into member;
  if not found then raise exception 'Cannot remove this administrator'; end if;
  insert into netash_private.security_events(actor,operation,subject) values(auth.uid(),'remove',member);
 elsif action_name is distinct from 'list' then raise exception 'Unknown operation';
 end if;
 return (select coalesce(jsonb_agg(jsonb_build_object('id',a.account,'email',u.email) order by u.email),'[]'::jsonb)
 from public.studio_access a left join auth.users u on u.id=a.account where not a.is_super);
end $$;
create or replace function public.studio_admins(action_name text,target text)
returns jsonb language sql security invoker set search_path='' as $$select netash_private.manage_admins(action_name,target)$$;
revoke all on function netash_private.manage_admins(text,text), public.studio_admins(text,text) from public,anon,authenticated;
grant execute on function netash_private.manage_admins(text,text), public.studio_admins(text,text) to authenticated;

-- Removing the last editor must not silently turn an existing project into an owner-only release.
create table if not exists netash_private.review_required(
 slug text primary key references public.studio_drafts(slug) on delete cascade
);
revoke all on netash_private.review_required from public,anon,authenticated;
create or replace function netash_private.mark_review_required() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.can_edit then
  insert into netash_private.review_required(slug) values(new.slug) on conflict do nothing;
 end if;
 return new;
end $$;
revoke all on function netash_private.mark_review_required() from public,anon,authenticated;
create or replace trigger remember_client_review after insert or update on public.studio_clients
 for each row execute function netash_private.mark_review_required();
insert into netash_private.review_required(slug)
 select slug from public.studio_clients where can_edit union select slug from public.studio_submissions
 on conflict do nothing;

-- No revision reuse, even by an administrator. The editor reads back the saved rev.
create or replace function netash_private.editor_revision() returns trigger language plpgsql set search_path='' as $$
begin
 if new.slug is distinct from old.slug then raise exception 'Project identity cannot change'; end if;
 new.rev=gen_random_uuid();
 return new;
end $$;
create or replace trigger editor_revision before update on public.studio_drafts
 for each row execute function netash_private.editor_revision();

-- Restrict this first rollout to standard, non-demo documents. No unsafe fallback.
create or replace function netash_private.public_projection(src jsonb) returns jsonb
language plpgsql immutable strict set search_path='' as $$
declare d jsonb; b jsonb; k text; blocks jsonb='[]'; item jsonb;
begin
 if src->>'design'='Visual' or coalesce(src->'demo','false'::jsonb)<>'false'::jsonb then
  raise exception 'Visual and demo publishing require separate review';
 end if;
 select coalesce(jsonb_object_agg(key,value),'{}') into d from jsonb_each(src)
 where key=any(string_to_array('first last role location intro portrait title about more accent background font light matrix rain speed density hello invite email chat github social order serviceIntro services experience extra work hub version button url notes sha256 testFlight captures equipment seo description hidden photos demo design payment merchant recipient reference phone map address hours layout art scene',' '));
 if coalesce(d->>'payment','') in ('','Off') then
  d=(d-array['merchant','recipient','reference'])||'{"payment":"Off"}'::jsonb;
 end if;
 for k in select jsonb_array_elements_text(d->'hidden') loop
  d=d-(case k when 'projects' then array['photos','captures','work','version','url','button','notes','sha256','testFlight','hub']
  when 'equipment' then array['equipment'] when 'experience' then array['experience']
  when 'expertise' then array['services','serviceIntro'] when 'about' then array['title','about','more'] else array[]::text[] end);
 end loop;
 for b in select jsonb_array_elements(src->'blocks') loop
  if coalesce(b->'hidden','false'::jsonb)<>'false'::jsonb or coalesce(jsonb_array_length(b->'items'),0)=0 then continue; end if;
  if b-array['id','type','title','heading','intro','subtitle','text','items','hidden','layout','image','copy','name','page','description'] <> '{}'::jsonb then
   raise exception 'Unreviewed block field';
  end if;
  blocks=blocks||jsonb_build_array(b);
 end loop;
 d=d||jsonb_build_object('blocks',blocks);
 -- Plain fields and tuple arrays cannot contain arbitrary objects.
 for item in select value from jsonb_each(d-'blocks') union all
   select value from jsonb_array_elements(blocks) as a(elem) cross join lateral jsonb_each(a.elem)
 loop
  if jsonb_typeof(item)='object' or jsonb_path_exists(item,'$.** ? (@.type() == "object")') then
   raise exception 'Unreviewed nested object';
  end if;
 end loop;
 return d;
end $$;
revoke all on function netash_private.public_projection(jsonb) from public,anon,authenticated;

-- Preserve existing administrator-only unpublish (DELETE), block direct publication.
revoke insert,update on public.studio_live from public,anon,authenticated;
revoke insert,update,delete on public.studio_history from public,anon,authenticated;
revoke insert,update,delete on public.studio_submissions from public,anon,authenticated;
create or replace function netash_private.release_draft(site text,expected uuid,document jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare draft jsonb; projected jsonb; published uuid=gen_random_uuid(); submitted uuid;
begin
 perform 1 from public.studio_access a join auth.users u on u.id=a.account
 where a.account=auth.uid() and netash_private.is_publisher() and u.email_confirmed_at is not null and u.is_anonymous is false
 and u.deleted_at is null and (u.banned_until is null or u.banned_until<now()) for share of a;
 if not found then raise insufficient_privilege using message='Owner required'; end if;
 select body into draft from public.studio_drafts where slug=site and rev=expected for update;
 if not found then return false; end if;
 select rev into submitted from public.studio_submissions where slug=site for update;
 if submitted is not null or exists(select 1 from netash_private.review_required where slug=site) then
  if submitted is distinct from expected then return false; end if;
 end if;
 projected=netash_private.public_projection(draft);
 if document is distinct from projected then raise exception 'Preview mismatch. Review the public fields.'; end if;
 insert into public.studio_live(slug,body,rev) values(site,projected,published)
 on conflict(slug) do update set body=excluded.body,rev=excluded.rev;
 insert into netash_private.security_events(actor,operation,site,revision,live_revision)
 values(auth.uid(),case when submitted is null then 'admin-publish' else 'approve-publish' end,site,expected,published);
 delete from public.studio_submissions where slug=site and rev=expected;
 return true;
end $$;
revoke all on function netash_private.release_draft(text,uuid,jsonb),public.studio_release(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function netash_private.release_draft(text,uuid,jsonb),public.studio_release(text,uuid,jsonb) to authenticated;
-- Independent final guard at the live table, including deletes. No client write grants.
create or replace function netash_private.guard_publication() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if not netash_private.is_publisher() then raise insufficient_privilege using message='Personal approval required'; end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end $$;
revoke all on function netash_private.guard_publication() from public,anon,authenticated;
create or replace trigger personal_approval before insert or update or delete on public.studio_live
 for each row execute function netash_private.guard_publication();
drop policy if exists publisher_delete on public.studio_live;
create policy publisher_delete on public.studio_live as restrictive for delete to authenticated using(netash_private.is_publisher());
-- Prevent a reassignment of a public hostname without owner approval.
drop policy if exists publisher_domains on public.studio_domains;
create policy publisher_domains on public.studio_domains as restrictive for all to authenticated
 using(netash_private.is_publisher()) with check(netash_private.is_publisher());
-- Only the designated publisher may convert an ordinary account into an administrator.
drop policy if exists owner_manages_members on public.studio_clients;
create policy owner_manages_members on public.studio_clients as restrictive for all to authenticated
 using(netash_private.is_publisher()) with check(netash_private.is_publisher());
-- Keep the existing project list, reviews and comments, but require an authenticated,
-- verified membership even when a user has received a valid link.
create or replace function netash_private.review_portal(ticket uuid,site text,note text) returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.studio_clients%rowtype;
begin
 if not exists(select 1 from auth.users u where u.id=auth.uid() and u.deleted_at is null
  and u.email_confirmed_at is not null and u.is_anonymous is false and (u.banned_until is null or u.banned_until<now()))
 then raise insufficient_privilege using message='Verified sign-in required';end if;
 if site is null and ticket is null then
  return coalesce((select jsonb_agg(jsonb_build_object('slug',r.slug,'project',r.project) order by r.project) from public.studio_clients m join public.studio_reviews r on r.slug=m.slug where m.account=auth.uid()),'[]'::jsonb);
 end if;
 select * into c from public.studio_clients m where
 (ticket is not null and m.account=auth.uid() and (site is null or m.slug=site) and m.review_key=ticket and m.valid_until>now()) or
 (ticket is null and m.slug=site and m.account=auth.uid()) limit 1;
 if not found or not exists(select 1 from public.studio_reviews where slug=c.slug) then raise exception 'No review access'; end if;
 if note is not null then
  if length(btrim(note)) not between 1 and 2000 or (select count(*) from public.studio_feedback where member=c.id and created>now()-interval '1 hour')>=30 then raise exception 'Invalid or too many requests'; end if;
  insert into public.studio_feedback(slug,member,client_name,message) values(c.slug,c.id,c.client_name,btrim(note));
  return '{"sent":true}'::jsonb;
 end if;
 return (select jsonb_build_object('slug',r.slug,'project',r.project,'body',r.body,'updated',r.updated) from public.studio_reviews r where r.slug=c.slug);
end$$;
revoke all on function netash_private.review_portal(uuid,text,text),public.studio_portal(uuid,text,text) from public,anon;
grant execute on function netash_private.review_portal(uuid,text,text),public.studio_portal(uuid,text,text) to authenticated;
create or replace function netash_private.assigned(s text) returns boolean
language sql stable security definer set search_path='' as $$
 select s<>'netash' and exists(select 1 from public.studio_clients c join auth.users u on u.id=c.account
  where c.account=auth.uid() and c.slug=s and c.can_edit and u.email_confirmed_at is not null
  and u.is_anonymous is false and u.deleted_at is null and (u.banned_until is null or u.banned_until<now()))
$$;
commit;

