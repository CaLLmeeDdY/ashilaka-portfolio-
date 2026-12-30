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

-- Keep only attributes consumed by the sandboxed renderer.
create or replace function netash_private.visual_attrs(attrs jsonb)
returns jsonb language sql immutable set search_path='' as $$
 select coalesce(jsonb_object_agg(key,value),'{}'::jsonb)
 from jsonb_each(attrs)
 where jsonb_typeof(value)='string' and
 (key=any(string_to_array('id class style title lang dir alt width height colspan rowspan role open hidden viewBox preserveAspectRatio d fill stroke stroke-width stroke-linejoin stroke-linecap fill-rule clip-rule points transform x y x1 x2 y1 y2 cx cy r rx ry opacity offset stop-color stop-opacity',' '))
  or key ~ '^(aria-[a-z-]+|data-v-[a-f0-9]+|data-(theme|aos|state|color-scheme|elementor-id|elementor-type))$')
$$;

create or replace function netash_private.visual_copy(v jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare
 n jsonb; a jsonb; e jsonb; edits jsonb; children jsonb; child jsonb; tag text;
 idx int=0; pos int; target int; cnt int; nodes jsonb[]='{}'; styles jsonb='[]'; sheet jsonb;
 levels int[]; images int=0; photo text; k text;
begin
 if jsonb_typeof(v->'nodes') is distinct from 'array' or jsonb_typeof(v->'styles') is distinct from 'array'
 or jsonb_typeof(v->'root') is distinct from 'object' then raise exception 'Missing Visual structure'; end if;
 cnt=jsonb_array_length(v->'nodes');
 if cnt not between 1 and 12001 or (v#>>'{nodes,0,tag}') is distinct from 'body' then raise exception 'Invalid Visual root'; end if;
 levels=array_fill(0,array[cnt]); levels[1]=1;
 for sheet in select jsonb_array_elements(v->'styles') loop
  if jsonb_typeof(sheet->'media') is distinct from 'string' then raise exception 'Invalid style media'; end if;
  if jsonb_typeof(sheet->'css')='string' then
   styles=styles||jsonb_build_array(jsonb_build_object('media',sheet->'media','css',sheet->'css'));
  elsif jsonb_typeof(sheet->'href')='string' and sheet->>'href' ~ '^https://[a-zA-Z0-9.-]+(/|$)' then
   styles=styles||jsonb_build_array(jsonb_build_object('media',sheet->'media','href',sheet->'href'));
  else raise exception 'Invalid style'; end if;
 end loop;
 for n in select jsonb_array_elements(v->'nodes') loop
  tag=n->>'tag';
  if levels[idx+1] not between 1 and 91 or tag is null or (idx>0 and tag='body') or
    not(tag=any(string_to_array('body main header nav footer aside section article address div span h1 h2 h3 h4 h5 h6 p ol ul li dl dt dd b strong em i s small sub sup mark a button img figure figcaption picture blockquote cite q pre code kbd samp time abbr del ins u hr br wbr table caption colgroup col thead tbody tfoot tr td th details summary center label bdi bdo svg g path circle rect line polyline polygon ellipse text tspan defs linearGradient radialGradient stop clipPath mask',' ')))
    or jsonb_typeof(n->'a') is distinct from 'object' or jsonb_typeof(n->'children') is distinct from 'array'
    then raise exception 'Invalid Visual node'; end if;
  a=netash_private.visual_attrs(n->'a');
  e=coalesce(n->'edit','{}'); edits='{}'; children='[]'; pos=0;
  foreach k in array array['color','background-color'] loop
   if e->>k ~ '^#[a-fA-F0-9]{6}$' then edits=edits||jsonb_build_object(k,e->>k);end if;
  end loop;
  photo=coalesce(nullif(e->>'photo',''),case when tag='img' then n#>>'{a,src}' end);
  if coalesce(photo,'')<>'' then
   if photo !~* '^(https://[a-z0-9.-]+(/|$)|/api/media[?]photo=[a-z0-9-]+/[a-f0-9-]+[.]webp$|data:image/(png|jpe?g|gif|webp|avif);base64,[a-z0-9+/=]+$)' then raise exception 'Invalid Visual photo'; end if;
   if tag='img' then a=a||jsonb_build_object('src',photo); images=images+1;
   else edits=edits||jsonb_build_object('photo',photo); end if;
  elsif tag='img' then a=a||'{"src":""}'::jsonb;end if;
  for child in select jsonb_array_elements(n->'children') loop
   if jsonb_typeof(child)='string' then
    if (e->'text')->(pos::text) is not null then
     child=(e->'text')->(pos::text);
     if jsonb_typeof(child)<>'string' then raise exception 'Invalid Visual text';end if;
    end if;
   elsif jsonb_typeof(child)='number' and child::text ~ '^[0-9]+$' then
    target=child::text::int;
    if target<=idx or target>=cnt or levels[target+1]<>0 then raise exception 'Invalid Visual tree'; end if;
    levels[target+1]=levels[idx+1]+1;
   else raise exception 'Invalid Visual child';end if;
   children=children||jsonb_build_array(child); pos=pos+1;
  end loop;
  nodes=array_append(nodes,jsonb_build_object('tag',tag,'a',a,'children',children)||
    case when edits='{}' then '{}'::jsonb else jsonb_build_object('edit',edits) end);
  idx=idx+1;
 end loop;
 return jsonb_build_object('nodes',nodes,'root',netash_private.visual_attrs(v->'root'),'styles',styles,'images',images);
end $$;
revoke all on function netash_private.visual_attrs(jsonb), netash_private.visual_copy(jsonb) from public,anon,authenticated;

create or replace function netash_private.public_projection(src jsonb) returns jsonb
language plpgsql immutable strict set search_path='' as $$
declare d jsonb; b jsonb; k text; blocks jsonb='[]'; item jsonb; demo boolean; cleaned jsonb; rec jsonb;
begin
 if src?'demo' and jsonb_typeof(src->'demo')<>'boolean' then raise exception 'Invalid demo flag';end if;
 demo=coalesce((src->>'demo')::boolean,false);
 select coalesce(jsonb_object_agg(key,value),'{}') into d from jsonb_each(src)
 where key=any(string_to_array('first last role location intro portrait title about more accent background font light matrix rain speed density hello invite email chat github social order serviceIntro services experience extra work hub version button url notes sha256 testFlight captures equipment seo description hidden photos demo design payment merchant recipient reference phone map address hours layout art scene kind artwork motion signature radius gap',' '));
 if demo then
  d=d-array['chat','phone','email','map','github','address','hours','url','button','notes','sha256','testFlight'];
  select coalesce(jsonb_agg(jsonb_build_array(x->0,x->1,'',x->3) order by ord),'[]') into cleaned
   from jsonb_array_elements(d->'extra') with ordinality as t(x,ord);
  d=d||jsonb_build_object('social','[]'::jsonb,'extra',cleaned);
 end if;
 if demo or coalesce(d->>'payment','') in ('','Off') then
  d=(d-array['merchant','recipient','reference'])||'{"payment":"Off"}'::jsonb;
 end if;
 for k in select jsonb_array_elements_text(d->'hidden') loop
  d=d-(case k when 'projects' then array['photos','captures','work','version','url','button','notes','sha256','testFlight','hub']
  when 'equipment' then array['equipment'] when 'experience' then array['experience']
  when 'expertise' then array['services','serviceIntro'] when 'about' then array['title','about','more'] else array[]::text[] end);
 end loop;
 for b in select jsonb_array_elements(src->'blocks') loop
  if coalesce(b->'hidden','false'::jsonb)<>'false'::jsonb or coalesce(jsonb_array_length(b->'items'),0)=0 then continue; end if;
  if demo and b->>'type'='Links' then continue;end if;
  if coalesce(b->>'type','') not in ('Gallery','Shop','Feature','Rooms','Menu','Testimonials','FAQ','Video','Links') then raise exception 'Unsupported block';end if;
  cleaned='[]';
  for rec in select jsonb_array_elements(b->'items') loop
   if jsonb_typeof(rec)<>'array' or exists(select from jsonb_array_elements(rec) x where jsonb_typeof(x)<>'string') then raise exception 'Invalid block row';end if;
   if demo and b->>'type' in ('Shop','Rooms','Feature') then
    if b->>'type'='Shop' then rec=jsonb_build_array(rec->0,rec->1,rec->2,rec->3,rec->4,'');
    else rec=jsonb_build_array(rec->0,rec->1,rec->2,rec->3,''); end if;
   end if;
   cleaned=cleaned||jsonb_build_array(rec);
  end loop;
  b=jsonb_set(b,'{items}',cleaned);
  if b-array['columns','id','type','title','heading','intro','subtitle','text','items','hidden','layout','image','copy','name','page','description'] <> '{}'::jsonb then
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
 if d->>'design'='Visual' then
  d=d||jsonb_build_object('visual',netash_private.visual_copy(src->'visual'));
 end if;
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

-- This returns permission for the caller only. No account identifiers are exposed.
create or replace function public.studio_can_publish() returns boolean
 language sql stable security invoker set search_path='' as $$select netash_private.is_publisher()$$;

create or replace function netash_private.publication_preview(site text, expected uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare draft jsonb; submitted uuid;
begin
 if not netash_private.is_publisher() then raise insufficient_privilege using message='Owner required'; end if;
 select body into draft from public.studio_drafts where slug=site and rev=expected;
 if not found then return jsonb_build_object('state','changed'); end if;
 select rev into submitted from public.studio_submissions where slug=site;
 if (submitted is not null or exists(select from netash_private.review_required where slug=site))
 and submitted is distinct from expected then return jsonb_build_object('state','resubmit'); end if;
 return jsonb_build_object('state','ready','document',netash_private.public_projection(draft));
end $$;
create or replace function public.studio_publication_preview(site text,expected uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select netash_private.publication_preview(site,expected)
$$;
revoke all on function public.studio_can_publish(),public.studio_publication_preview(text,uuid),netash_private.publication_preview(text,uuid) from public,anon,authenticated;
grant execute on function public.studio_can_publish(),public.studio_publication_preview(text,uuid),netash_private.publication_preview(text,uuid) to authenticated;
commit;
