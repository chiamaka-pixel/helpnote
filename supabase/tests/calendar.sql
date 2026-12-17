begin;
insert into auth.users (id) values ('53626148-a782-423b-bc99-94834e315126');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}', true);

do $$
declare
  fixture_date date := '2026-12-16';
  task uuid := '40000000-0000-4000-8000-000000000001';
  manual uuid := '70000000-0000-4000-8000-000000000001';
begin
  update public.tasks set due_date = fixture_date where id = task;
  insert into public.calendar_entries (id,title,event_date) values (manual,'Manual entry',fixture_date);
  update public.calendar_entries set title='Updated entry' where id=manual;
  if not exists(select from public.calendar_entries where id=manual and title='Updated entry') then
    raise exception 'Manual agenda insert or update failed';
  end if;
  if exists(select from public.pending_calendar_task_reminders(fixture_date)) then
    raise exception 'Task reminders should require an opt-in';
  end if;
  insert into public.calendar_task_reminders (task_id) values (task);
  if exists(select from public.pending_calendar_task_reminders(fixture_date-1))
    or not exists(select from public.pending_calendar_task_reminders(fixture_date) where task_id=task and due_date=fixture_date) then
    raise exception 'Task due window is incorrect';
  end if;
  insert into public.calendar_task_acknowledgments (task_id,due_date) values (task,fixture_date) on conflict do nothing;
  insert into public.calendar_task_acknowledgments (task_id,due_date) values (task,fixture_date) on conflict do nothing;
  if (select count(*) from public.calendar_task_acknowledgments) <> 1
    or exists(select from public.pending_calendar_task_reminders(fixture_date)) then
    raise exception 'Acknowledgment must hide a slot and be idempotent';
  end if;
  update public.tasks set due_date=fixture_date+2 where id=task;
  if not exists(select from public.pending_calendar_task_reminders(fixture_date+2) where task_id=task and due_date=fixture_date+2)
    or not exists(select from public.calendar_task_acknowledgments where task_id=task and due_date=fixture_date) then
    raise exception 'Reminder must follow the current task while preserving history';
  end if;
  begin
    insert into public.calendar_task_acknowledgments (task_id,due_date) values (task,fixture_date+1);
    raise exception 'Accepted acknowledgment for an unrelated date';
  exception when insufficient_privilege then null;
  end;
  update public.calendar_task_reminders set enabled=false where task_id=task;
  if exists(select from public.pending_calendar_task_reminders(fixture_date+2)) then
    raise exception 'Disabled reminder is still active';
  end if;
  update public.calendar_task_reminders set enabled=true where task_id=task;
  update public.tasks set status='completed' where id=task;
  if exists(select from public.pending_calendar_task_reminders(fixture_date+2)) then
    raise exception 'A legacy-completed task is still active';
  end if;
  update public.tasks set status='open', due_date=null where id=task;
  if exists(select from public.pending_calendar_task_reminders(fixture_date+2)) then
    raise exception 'Undated task is still active';
  end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315126","app_metadata":{"helpnote_owner":true}}', true);
do $$
begin
  if exists(select from public.calendar_entries) or exists(select from public.calendar_task_reminders)
    or exists(select from public.calendar_task_acknowledgments) or exists(select from public.pending_calendar_task_reminders('2027-01-01')) then
    raise exception 'Another owner can read calendar or reminder rows';
  end if;
  delete from public.calendar_entries;
  if found then
    raise exception 'Another owner can delete calendar entries';
  end if;
  begin
    insert into public.calendar_task_reminders (task_id) values ('40000000-0000-4000-8000-000000000001');
    raise exception 'Cross-owner task reminder write';
  exception when foreign_key_violation then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":false}}', true);
do $$ begin
  if exists(select from public.calendar_entries) or exists(select from public.pending_calendar_task_reminders('2027-01-01')) then
    raise exception 'User without owner claim can access the calendar';
  end if;
end $$;

set local role anon;
do $$ begin
  begin
    perform public.pending_calendar_task_reminders('2027-01-01');
    raise exception 'Anonymous reminder RPC call succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
