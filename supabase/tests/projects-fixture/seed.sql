insert into auth.users (id) values ('53626148-a782-423b-bc99-94834e315125');
set role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}', false);
insert into public.profiles default values;
insert into public.user_settings (theme, time_zone) values ('dark', 'Africa/Lagos');
insert into public.categories (id, name) values ('10000000-0000-4000-8000-000000000001', 'Field notes');
insert into public.projects (id, title, description, status) values
  ('20000000-0000-4000-8000-000000000001', 'Community Archive', 'Digitize a community collection.', 'On hold'),
  ('20000000-0000-4000-8000-000000000002', 'Reading Room', 'Catalogue printed material.' || repeat(' legacy description', 1000), 'Completed');
insert into public.projects (title) select 'Library project ' || n from generate_series(1, 25) n;
insert into public.notes (id, title, plain_text, document, project_id, category_id)
values ('30000000-0000-4000-8000-000000000001', 'Archive brief', 'Sort by accession date.',
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Sort by accession date."}]}]}',
  '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001');
insert into public.tasks (id, title, project_id)
values ('40000000-0000-4000-8000-000000000001', 'Label archive boxes', '20000000-0000-4000-8000-000000000001');
insert into public.recordings (id, title, mime_type, bytes, duration_ms)
values ('50000000-0000-4000-8000-000000000001', 'Archive interview', 'audio/webm', 500, 1000);
insert into storage.objects (bucket_id, name, owner_id) values
('voice-recordings','53626148-a782-423b-bc99-94834e315125/50000000-0000-4000-8000-000000000001','53626148-a782-423b-bc99-94834e315125');
update public.recordings set status = 'ready' where id = '50000000-0000-4000-8000-000000000001';
insert into public.transcripts (recording_id, content)
values ('50000000-0000-4000-8000-000000000001', 'Store the index near the entrance.');
reset role;

-- Freeze every v1 field, including IDs, relationship keys and timestamps.
create schema fixture;
create table fixture.v1_snapshot (table_name text primary key, records jsonb not null);
do $$
declare relation text;
begin
  foreach relation in array array['profiles','projects','notes','tasks','categories','recordings','transcripts','user_settings'] loop
    execute format('insert into fixture.v1_snapshot values (%L, (select jsonb_agg(to_jsonb(t) order by id) from public.%I t))', relation, relation);
  end loop;
end $$;
