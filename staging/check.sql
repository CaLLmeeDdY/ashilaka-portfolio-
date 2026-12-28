begin;
do $$ begin
 if has_function_privilege('authenticated','netash_reserve(text,bigint)','execute')
 or has_function_privilege('anon','netash_limit(text,integer)','execute')
 or has_table_privilege('anon','studio_profiles','select')
 then raise exception 'Unexpected access'; end if;
end $$;
set local role service_role;
do $$ begin
 if not netash_limit(repeat('a',64),1) then raise exception 'first denied'; end if;
 if netash_limit(repeat('a',64),1) then raise exception 'limit bypassed'; end if;
end $$;
set local role authenticated;
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000001';
insert into studio_profiles(body) values ('{"name":"A"}');
insert into studio_business(body) values ('{"name":"Invoice","currency":"KES","total":10000,"stage":"Invoice","payments":[]}');
set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
do $$ begin
 if exists(select 1 from studio_profiles) or exists(select 1 from studio_business)
 then raise exception 'Cross account read'; end if;
 update studio_profiles set body='{}';
 if found then raise exception 'Cross account update'; end if;
end $$;

reset role;
do $$ begin
 perform netash_reserve('NS-test-mail',10000);
 if netash_receipt('NS-test-mail',999) then raise exception 'amount mismatch'; end if;
 perform netash_receipt('NS-test-mail',10000);
 perform netash_receipt('NS-test-mail',10000);
 perform netash_private.drain();
 perform netash_private.drain();
 if (select count(*) from netash_private.mail_preview)<>1 then raise exception 'mail duplicate'; end if;
end $$;
rollback;
