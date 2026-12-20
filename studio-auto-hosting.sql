-- Apply after studio-hosting.sql. Existing invoices stay manual.
alter table public.studio_hosting_orders
 add column setup_hash text check(setup_hash ~ '^[a-f0-9]{64}$'),
 add column setup_rev uuid,
 add column setup_done timestamptz,
 add column setup_lease uuid,
 add column setup_until timestamptz,
 add constraint setup_pair check ((setup_hash is null) = (setup_rev is null) and (setup_hash is null or not sandbox));
grant insert(id,setup_hash,setup_rev) on public.studio_hosting_orders to authenticated;
create unique index studio_one_auto_host on public.studio_hosting_orders(domain) where active and setup_hash is not null;

-- Only the owner can issue an order. Hold a short lease across provider calls.
-- The server derives the per-invoice capability. Store only its SHA-256.
create function netash_private.host_step(invoice uuid,proof text,operation text,lease uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare o public.studio_hosting_orders; result jsonb;
begin
 select * into o from public.studio_hosting_orders
 where id=invoice and active and not sandbox and setup_hash=encode(sha256(convert_to(proof,'UTF8')),'hex')
 for update;
 if not found or lease is null then return null; end if;
 if o.setup_done is not null then return '{"done":true}'::jsonb; end if;
 if operation='unlock' then
  update public.studio_hosting_orders set setup_until=null,setup_lease=null where id=o.id and setup_lease=lease;
  return '{}'::jsonb;
 end if;
 if not exists(select from public.studio_live l where l.slug=o.slug and l.rev=o.setup_rev)
 or not exists(select from public.studio_drafts d where d.slug=o.slug and d.body->>'domainRequest'=o.domain)
 or exists(select from public.studio_domains m where m.domain=o.domain and m.slug<>o.slug)
 then return '{"blocked":true}'::jsonb; end if;
 if operation='claim' then
  if o.setup_until>now() then return '{"busy":true}'::jsonb; end if;
  update public.studio_hosting_orders set setup_until=now()+interval '2 minutes',setup_lease=lease where id=o.id;
  return jsonb_build_object('slug',o.slug,'domain',o.domain,'kes',o.kes);
 elsif operation='map' and o.setup_lease=lease and o.setup_until>now() then
  insert into public.studio_domains(domain,slug) values(o.domain,o.slug) on conflict do nothing;
  if not exists(select from public.studio_domains where domain=o.domain and slug=o.slug) then return null; end if;
  update public.studio_hosting_orders set setup_done=now(),setup_until=null,setup_lease=null where id=o.id;
  return '{"done":true}'::jsonb;
 end if;
 return null;
end$$;
create function public.studio_host_step(invoice uuid,proof text,operation text,lease uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select netash_private.host_step(invoice,proof,operation,lease)
$$;
revoke all on function netash_private.host_step(uuid,text,text,uuid), public.studio_host_step(uuid,text,text,uuid) from public,authenticated;
grant execute on function netash_private.host_step(uuid,text,text,uuid), public.studio_host_step(uuid,text,text,uuid) to anon;
