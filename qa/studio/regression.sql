begin;
insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ('10000000-0000-4000-8000-00000000ac01','studio-a@example.invalid',now(),false);
insert into public.studio_drafts(slug,body) values ('qa-site-a','{}'),('qa-site-b','{}');
insert into public.studio_reviews(slug,project,body) values ('qa-site-a','A','{"first":"A"}'),('qa-site-b','B','{}');
select set_config('request.jwt.claim.sub',(select account::text from public.studio_access limit 1),true);
set local role authenticated;
insert into public.studio_clients(slug,client_name,email,can_edit)values('qa-site-a','Tester','studio-a@example.invalid',true);
set local request.jwt.claim.sub='10000000-0000-4000-8000-00000000ac01';
select public.studio_claim();
do $$declare v uuid;begin
 if (select count(*) from public.studio_drafts)<>1 then raise exception 'scope'; end if;
 update public.studio_drafts set body='{"first":"Edited"}' where slug='qa-site-a' returning rev into v;
 if v is null or not public.studio_submit('qa-site-a',v) then raise exception 'save';end if;
 update public.studio_drafts set body='{}' where slug='qa-site-b'; if found then raise exception 'cross';end if;
 begin insert into public.studio_live(slug,body) values('qa-site-a','{}');raise exception 'published';exception when insufficient_privilege then null;end;
 begin insert into public.studio_domains values('qa.invalid','qa-site-a');raise exception 'domain';exception when insufficient_privilege then null;end;
 begin perform public.studio_release('qa-site-a',v,'{}');raise exception 'released';exception when others then if sqlerrm<>'Owner required' then raise;end if;end;
 update public.studio_drafts set body='{}' where slug='qa-site-a';
end$$;
reset role;
select set_config('request.jwt.claim.sub',(select account::text from public.studio_access limit 1),true);
set local role authenticated;
do $$begin
 if public.studio_release('qa-site-a',(select rev from public.studio_submissions where slug='qa-site-a'),'{}') then raise exception 'stale';end if;
 if public.studio_release('qa-site-a',(select rev from public.studio_drafts where slug='qa-site-a'),'{"payment":"Off","blocks":[]}') then raise exception 'unsubmitted';end if;
 begin insert into public.studio_live(slug,body) values('qa-site-a','{}');raise exception 'direct admin publish';exception when insufficient_privilege then null;end;
end$$;
set local request.jwt.claim.sub='10000000-0000-4000-8000-00000000ac01';
do $$declare v uuid;begin
 begin perform public.studio_admins('list','');raise exception 'admin list';exception when insufficient_privilege then null;end;
 update public.studio_drafts set body='{"first":"A","projectName":"internal","unknown":"private","merchant":"private"}' where slug='qa-site-a' returning rev into v;
 if not public.studio_submit('qa-site-a',v) then raise exception 'resubmit';end if;
end$$;
reset role;
select set_config('request.jwt.claim.sub',(select account::text from public.studio_access limit 1),true);
set local role authenticated;
do $$declare v uuid; doc jsonb='{"first":"A","payment":"Off","blocks":[]}';begin
 select rev into strict v from public.studio_submissions where slug='qa-site-a';
 begin perform public.studio_release('qa-site-a',v,'{"first":"wrong"}'); raise exception 'tamper';exception when others then if sqlerrm not like 'Preview mismatch%' then raise;end if;end;
 if exists(select from public.studio_live where slug='qa-site-a') then raise exception 'partial publication';end if;
 if public.studio_release('qa-site-a',v,doc) is not true then raise exception 'valid release';end if;
 if (select body from public.studio_live where slug='qa-site-a') is distinct from doc then raise exception 'private field';end if;
 if public.studio_release('qa-site-a',v,doc) then raise exception 'replay';end if;
 insert into public.studio_domains values('qa.invalid','qa-site-a');
 update public.studio_clients set can_edit=false where slug='qa-site-a';
 if public.studio_release('qa-site-a',v,doc) then raise exception 'role change bypass';end if;
end$$;
set local request.jwt.claim.sub='10000000-0000-4000-8000-00000000ac01';
do $$begin if exists(select 1 from public.studio_drafts) then raise exception 'revoke';end if;end$$;
set local role anon;
do $$begin
 if public.studio_domain_site('qa.invalid') is distinct from 'qa-site-a' then raise exception 'domain';end if;
 if has_function_privilege(current_user,'public.studio_release(text,uuid,jsonb)','execute') then raise exception 'anonymous privilege';end if;
end$$;
rollback;

