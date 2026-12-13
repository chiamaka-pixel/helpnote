-- Run as the local Supabase database administrator. All fixtures roll back.
begin;

-- Simulate a legacy permissive policy shared by other buckets.
create policy helpnote_test_broad_storage on storage.objects for all to anon, authenticated
using (true) with check (true);

do $$
begin
  if not exists (select from storage.buckets where id = 'voice-recordings' and not public
    and file_size_limit = 26214400 and allowed_mime_types @> array['audio/webm', 'audio/mp4', 'audio/ogg']) then
    raise exception 'Private audio bucket configuration is missing';
  end if;
end;
$$;

insert into auth.users (id) values
  ('773af285-208b-46c1-a860-72a0892ff001'),
  ('773af285-208b-46c1-a860-72a0892ff002');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"773af285-208b-46c1-a860-72a0892ff001","role":"authenticated","app_metadata":{"helpnote_owner":true}}', true);

insert into public.profiles default values;
insert into public.user_settings (theme) values ('light');
insert into public.projects (id, title) values ('773af285-208b-46c1-a860-72a0892ff003', 'Owner project');
insert into public.categories (id, name) values ('773af285-208b-46c1-a860-72a0892ff004', 'Owner category');
insert into public.notes (id, title, project_id, category_id, document) values (
  '773af285-208b-46c1-a860-72a0892ff005', 'Owner note',
  '773af285-208b-46c1-a860-72a0892ff003', '773af285-208b-46c1-a860-72a0892ff004',
  '{"type":"doc","content":[{"type":"taskList","content":[{"type":"taskItem","attrs":{"checked":true},"content":[{"type":"paragraph"}]}]}]}'
);
insert into public.tasks (title, description, project_id)
values ('Owner task', 'Searchable owner task description', '773af285-208b-46c1-a860-72a0892ff003');
insert into public.recordings (id, title, mime_type, bytes, duration_ms)
values ('773af285-208b-46c1-a860-72a0892ff006', 'Owner recording', 'audio/webm', 500, 1000);
insert into storage.objects (bucket_id, name, owner_id) values (
  'voice-recordings', '773af285-208b-46c1-a860-72a0892ff001/773af285-208b-46c1-a860-72a0892ff006',
  '773af285-208b-46c1-a860-72a0892ff001'
);
update public.recordings set status = 'ready';
insert into public.transcripts (recording_id, content)
values ('773af285-208b-46c1-a860-72a0892ff006', 'Owner transcript');
update public.notes set pinned = true where revision = 0;

do $$
begin
  if not exists (select from public.notes where pinned and revision = 1
    and document #>> '{content,0,content,0,attrs,checked}' = 'true') then
    raise exception 'Owner note revision or editor document did not persist';
  end if;
  if not exists (select from storage.objects where bucket_id = 'voice-recordings') then
    raise exception 'Owner could not read audio object';
  end if;
  if not exists (select from public.tasks where description = 'Searchable owner task description') then
    raise exception 'Owner task description did not persist';
  end if;
  begin
    update public.tasks set priority = 'invalid';
    raise exception 'Invalid priority was accepted';
  exception when check_violation then null;
  end;
  update public.notes set title = 'Stale title' where revision = 0;
  if found then raise exception 'Stale note revision matched'; end if;
  update storage.objects set name = 'changed' where bucket_id = 'voice-recordings';
  if found then raise exception 'Storage object overwrite succeeded'; end if;
end;
$$;

select set_config('request.jwt.claims',
  '{"sub":"773af285-208b-46c1-a860-72a0892ff002","role":"authenticated","app_metadata":{"helpnote_owner":true}}', true);

do $$
declare
  table_name text;
  visible boolean;
begin
  foreach table_name in array array['profiles','categories','notes','tasks','projects','recordings','transcripts','user_settings'] loop
    execute format('select exists (select 1 from public.%I)', table_name) into visible;
    if visible then raise exception 'Cross-owner select succeeded on %', table_name; end if;
  end loop;
  if exists (select from storage.objects where bucket_id = 'voice-recordings') then
    raise exception 'Cross-owner audio select succeeded';
  end if;

  update public.notes set pinned = false;
  if found then raise exception 'Cross-owner note update succeeded'; end if;
  delete from public.projects;
  if found then raise exception 'Cross-owner project deletion succeeded'; end if;
  delete from storage.objects where bucket_id = 'voice-recordings';
  if found then raise exception 'Cross-owner audio deletion succeeded'; end if;

  begin
    insert into public.notes (user_id) values ('773af285-208b-46c1-a860-72a0892ff001');
    raise exception 'Cross-owner insert succeeded';
  exception when insufficient_privilege then null;
  end;
  insert into public.notes (title) values ('Second owner note');
  begin
    update public.notes set user_id = '773af285-208b-46c1-a860-72a0892ff001';
    raise exception 'Ownership transfer succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.notes set project_id = '773af285-208b-46c1-a860-72a0892ff003';
    raise exception 'Cross-owner note project reference succeeded';
  exception when foreign_key_violation then null;
  end;
  begin
    update public.notes set category_id = '773af285-208b-46c1-a860-72a0892ff004';
    raise exception 'Cross-owner category reference succeeded';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.tasks (title, project_id) values ('Invalid task', '773af285-208b-46c1-a860-72a0892ff003');
    raise exception 'Cross-owner task project reference succeeded';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.transcripts (recording_id) values ('773af285-208b-46c1-a860-72a0892ff006');
    raise exception 'Cross-owner transcript reference succeeded';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into storage.objects (bucket_id, name, owner_id) values (
      'voice-recordings', '773af285-208b-46c1-a860-72a0892ff001/foreign',
      '773af285-208b-46c1-a860-72a0892ff002'
    );
    raise exception 'Foreign audio namespace upload succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into storage.objects (bucket_id, name, owner_id) values (
      'voice-recordings', '773af285-208b-46c1-a860-72a0892ff002/unassigned',
      '773af285-208b-46c1-a860-72a0892ff002'
    );
    raise exception 'Audio upload without metadata succeeded';
  exception when insufficient_privilege then null;
  end;
end;
$$;

select set_config('request.jwt.claims',
  '{"sub":"773af285-208b-46c1-a860-72a0892ff002","role":"authenticated"}', true);
do $$
begin
  if exists (select from public.notes) then raise exception 'Unprovisioned account read private data'; end if;
  begin
    insert into public.notes default values;
    raise exception 'Unprovisioned account wrote private data';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role anon;
select set_config('request.jwt.claims', '{}', true);
do $$
begin
  begin
    perform 1 from public.notes;
    raise exception 'Anonymous note select succeeded';
  exception when insufficient_privilege then null;
  end;
  if exists (select from storage.objects where bucket_id = 'voice-recordings') then
    raise exception 'Anonymous audio select succeeded';
  end if;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"773af285-208b-46c1-a860-72a0892ff001","role":"authenticated","app_metadata":{"helpnote_owner":true}}', true);
delete from public.projects;
delete from public.categories;
delete from storage.objects where bucket_id = 'voice-recordings';
delete from public.recordings;

do $$
begin
  if not exists (select from public.notes where project_id is null and category_id is null and revision >= 2) then
    raise exception 'Deleting the project or category deleted the linked note or left a dangling relation';
  end if;
  if not exists (select from public.tasks where project_id is null) then
    raise exception 'Deleting a project deleted the linked task or left a dangling relation';
  end if;
  if exists (select from public.transcripts) then raise exception 'Deleting a recording left a transcript'; end if;
  if exists (select from storage.objects where bucket_id = 'voice-recordings') then raise exception 'Owner could not delete audio'; end if;
end;
$$;

rollback;
