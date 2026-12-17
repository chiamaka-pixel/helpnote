begin;
insert into auth.users (id) values ('53626148-a782-423b-bc99-94834e315126');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"53626148-a782-423b-bc99-94834e315126","app_metadata":{"helpnote_owner":true}}',true);
insert into public.recordings(title,mime_type,bytes,duration_ms,id)
  values('Foreign clip','audio/webm',400,100,'51000000-0000-4000-8000-000000000001');
select set_config('request.jwt.claims','{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}',true);
do $$
declare p uuid := '20000000-0000-4000-8000-000000000001';
declare transcript uuid;
begin
  select id into strict transcript from public.transcripts where recording_id='50000000-0000-4000-8000-000000000001';
  insert into public.project_entries(project_id,kind,title,transcript_id) values(p,'resource','Interview transcript',transcript);
  insert into public.project_entries(project_id,kind,title,details)
    values(p,'repository','Example source','{"url":"https://github.com/example/project"}');
  begin
    insert into public.project_entries(project_id,kind,title,details)
      values(p,'repository','Duplicate source','{"url":"https://github.com/Example/Project"}');
    raise exception 'Duplicate repository URL accepted';
  exception when unique_violation then null;
  end;
  insert into public.project_entries(project_id,kind,title,details)
    values(p,'commercial','Hosting estimate','{"operating_cost":"1200.50","currency":"NGN"}');
  begin
    insert into public.project_entries(project_id,kind,title,details)
      values(p,'commercial','Invalid estimate','{"operating_cost":"-1.00","currency":"NGN"}');
    raise exception 'Negative estimate accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.project_entries(project_id,kind,title,recording_id)
      values(p,'resource','Foreign clip','51000000-0000-4000-8000-000000000001');
    raise exception 'Foreign-owner recording link accepted';
  exception when foreign_key_violation then null;
  end;
end $$;
rollback;
