begin;
insert into auth.users(id) values ('cc240000-0000-4000-8000-000000000001'),('cc240000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"cc240000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}',true);
insert into public.career_profiles(full_name) values ('Fixture owner');
insert into public.career_profile_items(kind,title) values ('skills','Fixture skill');
insert into public.career_document_drafts(id,kind,title,content) values
 ('cc240000-0000-4000-8000-000000000010','cv','Fixture CV','{"full_name":"Fixture Owner","skills":"Selected skill"}');
insert into public.career_document_versions(draft_id,draft_updated_at,kind,title,template,content)
 select id,updated_at,kind,'Wrong client title',template,'{"skills":"Wrong client content"}'::jsonb
 from public.career_document_drafts where id='cc240000-0000-4000-8000-000000000010';
insert into public.career_document_versions(draft_id,draft_updated_at,kind,title,template,content)
 select id,updated_at,kind,title,template,content from public.career_document_drafts
 where id='cc240000-0000-4000-8000-000000000010' on conflict(user_id,draft_id,draft_updated_at) do nothing;
update public.career_document_drafts set content='{"skills":"New draft"}' where id='cc240000-0000-4000-8000-000000000010';
do $$
begin
 if (select count(*) from public.career_document_versions)<>1
 or (select content->>'skills' from public.career_document_versions)<>'Selected skill'
 or (select title from public.career_document_versions)<>'Fixture CV' then
   raise exception 'Immutable snapshot copy or retry failed';
 end if;
 begin
  update public.career_document_versions set title='Tampered';
  raise exception 'Snapshot update allowed';
 exception when insufficient_privilege then null;
 end;
 begin
  delete from public.career_document_versions;
  raise exception 'Snapshot delete allowed';
 exception when insufficient_privilege then null;
 end;
 begin
  insert into public.career_profile_items(kind,title) values ('invalid','Should fail');
  raise exception 'Invalid kind allowed';
 exception when check_violation then null;
 end;
end $$;
select set_config('request.jwt.claims','{"sub":"cc240000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}',true);
do $$
begin
 if exists(select from public.career_profiles) or exists(select from public.career_profile_items)
 or exists(select from public.career_document_drafts) or exists(select from public.career_document_versions)
 or exists(select from public.career_document_submissions) then raise exception 'Cross-owner access allowed'; end if;
 begin
  insert into public.career_document_versions(draft_id,draft_updated_at,kind,title,template,content)
   values ('cc240000-0000-4000-8000-000000000010', now(),'cv','Cross owner','classic','{}');
  raise exception 'Cross-owner snapshot allowed';
 exception when raise_exception then
  if sqlerrm='Cross-owner snapshot allowed' then raise; end if;
 end;
end $$;
select set_config('request.jwt.claims','{"sub":"cc240000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":false}}',true);
do $$ begin
 if exists(select from public.career_profiles) or exists(select from public.career_document_drafts) then raise exception 'Non-owner read allowed'; end if;
end $$;
set local role anon;
do $$ begin
 begin
  perform id from public.career_profiles;
  raise exception 'Anonymous read allowed';
 exception when insufficient_privilege then null;
 end;
end $$;
rollback;
