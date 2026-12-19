-- Writes must go through the site's publication policy, never direct client history inserts.
create function netash_private.studio_snapshot() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_schema <> 'public' or tg_table_name <> 'studio_live' then raise exception 'Invalid history source'; end if;
 insert into public.studio_history(slug,body) values(new.slug,new.body);
 delete from public.studio_history where slug=new.slug and rev in (select rev from public.studio_history where slug=new.slug order by saved desc,rev desc offset 15);
 return new;
end $$;
revoke all on function netash_private.studio_snapshot() from public,anon,authenticated;
create or replace trigger studio_record after insert or update on public.studio_live for each row execute function netash_private.studio_snapshot();
