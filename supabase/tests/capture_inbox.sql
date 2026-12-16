begin;

insert into auth.users (id) values
  ('acaf0000-0000-4000-8000-000000000001'),
  ('acaf0000-0000-4000-8000-000000000002');

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"acaf0000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}', true);
insert into public.notes (id, title) values ('acaf1000-0000-4000-8000-000000000001', 'Other owner note');
insert into public.capture_items (id, title) values ('acaf2000-0000-4000-8000-000000000001', 'Other owner capture');

select set_config('request.jwt.claims',
  '{"sub":"acaf0000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}', true);
insert into public.capture_items (id, body, source_url) values
  ('acaf2000-0000-4000-8000-000000000002', E'Captured draft\n\nSecond paragraph', 'https://example.test/material');
insert into public.capture_items (id, title) values
  ('acaf2000-0000-4000-8000-000000000003', 'Link to canonical task'),
  ('acaf2000-0000-4000-8000-000000000004', 'Archive and restore'),
  ('acaf2000-0000-4000-8000-000000000005', 'Reject a cross-owner destination');
insert into public.tasks (id, title, description)
  values ('acaf3000-0000-4000-8000-000000000001', 'Existing task', 'Original details');

do $$
declare
  first_note uuid;
  task uuid;
begin
  if exists (select 1 from public.capture_items where id = 'acaf2000-0000-4000-8000-000000000001') then
    raise exception 'Another owner could read the capture';
  end if;
  begin
    perform public.process_capture_item('acaf2000-0000-4000-8000-000000000001', 'task');
    raise exception 'Another owner could process the capture';
  exception when no_data_found then
    null;
  end;
  begin
    perform public.process_capture_item('acaf2000-0000-4000-8000-000000000005', 'note',
      'acaf1000-0000-4000-8000-000000000001');
    raise exception 'Another owner note could be linked';
  exception when no_data_found then
    null;
  end;

  first_note := public.process_capture_item('acaf2000-0000-4000-8000-000000000002', 'note');
  if first_note is distinct from public.process_capture_item('acaf2000-0000-4000-8000-000000000002', 'note') then
    raise exception 'Note retry did not reuse the same ID';
  end if;
  if (select count(*) from public.notes where title = 'Captured draft') <> 1 then
    raise exception 'Capture retry duplicated or lost its canonical note';
  end if;
  if not exists (select 1 from public.notes where id = first_note
    and plain_text = E'Captured draft\n\nSecond paragraph\n\nhttps://example.test/material'
    and document #>> '{content,2,content,0,text}' = 'Second paragraph') then
    raise exception 'The captured formatting or URL was lost';
  end if;
  begin
    perform public.process_capture_item('acaf2000-0000-4000-8000-000000000002', 'task');
    raise exception 'A processed capture could create a second destination';
  exception when check_violation then
    null;
  end;

  if public.process_capture_item('acaf2000-0000-4000-8000-000000000003', 'task',
    'acaf3000-0000-4000-8000-000000000001') is distinct from 'acaf3000-0000-4000-8000-000000000001'::uuid then
    raise exception 'The capture did not reuse its existing task';
  end if;
  if (select description from public.tasks where id = 'acaf3000-0000-4000-8000-000000000001')
     is distinct from 'Original details' then
    raise exception 'Linking changed the existing task';
  end if;

  update public.capture_items set archived_at = now() where id = 'acaf2000-0000-4000-8000-000000000004';
  begin
    perform public.process_capture_item('acaf2000-0000-4000-8000-000000000004', 'task');
    raise exception 'An archived capture could be processed';
  exception when check_violation then
    null;
  end;
  update public.capture_items set archived_at = null where id = 'acaf2000-0000-4000-8000-000000000004';
  task := public.process_capture_item('acaf2000-0000-4000-8000-000000000004', 'task');
  if not exists (select 1 from public.tasks where id = task and title = 'Archive and restore') then
    raise exception 'A restored capture could not create a task';
  end if;

  delete from public.notes where id = first_note;
  if not exists (select 1 from public.capture_items where id = 'acaf2000-0000-4000-8000-000000000002'
    and processed_as = 'note' and note_id is null) then
    raise exception 'Deleting a note erased capture provenance';
  end if;
  if public.process_capture_item('acaf2000-0000-4000-8000-000000000002', 'note') is not null then
    raise exception 'A retry unexpectedly recreated a removed destination';
  end if;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"acaf0000-0000-4000-8000-000000000001","app_metadata":{}}', true);
do $$
begin
  if exists (select 1 from public.capture_items) then
    raise exception 'A signed-in user without the owner claim could read an inbox';
  end if;
  begin
    perform public.process_capture_item('acaf2000-0000-4000-8000-000000000004', 'task');
    raise exception 'A signed-in user without the owner claim could call the RPC';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

reset role;
set local role anon;
do $$
begin
  if has_table_privilege('public.capture_items', 'select') or
     has_function_privilege('public.process_capture_item(uuid,text,uuid)', 'execute') then
    raise exception 'Anonymous capture privileges should be denied';
  end if;
end;
$$;

rollback;
