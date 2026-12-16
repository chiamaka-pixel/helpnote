begin;

do $$
declare
  fixture_owner uuid;
  test_task uuid;
begin
  select user_id into fixture_owner
  from public.projects limit 1;

  if fixture_owner is null then
    raise exception 'Fixture owner not found';
  end if;

  perform set_config(
    'request.jwt.claims',
    json_build_object(
      'sub', fixture_owner,
      'app_metadata',
      json_build_object('helpnote_owner', true)
    )::text,
    true
  );

  insert into public.tasks
    (user_id, title, due_date, status)
  values
    (fixture_owner, 'Reminder regression test', current_date, 'open')
  returning id into test_task;

  insert into public.calendar_task_reminders
    (user_id, task_id, enabled)
  values
    (fixture_owner, test_task, true);

  if not exists (
    select 1
    from public.pending_calendar_task_reminders(current_date)
    where task_id = test_task
  ) then
    raise exception 'Due reminder missing';
  end if;

  update public.calendar_task_reminders
  set snoozed_until = now() + interval '1 hour',
      snoozed_due_date = current_date
  where task_id = test_task;

  if exists (
    select 1
    from public.pending_calendar_task_reminders(current_date)
    where task_id = test_task
  ) then
    raise exception 'Snoozed reminder still visible';
  end if;

  update public.calendar_task_reminders
  set snoozed_until = now() - interval '1 minute'
  where task_id = test_task;

  if not exists (
    select 1
    from public.pending_calendar_task_reminders(current_date)
    where task_id = test_task
  ) then
    raise exception 'Expired snooze did not return';
  end if;

  update public.calendar_task_reminders
  set snoozed_until = now() + interval '1 hour'
  where task_id = test_task;

  update public.tasks
  set due_date = current_date - 1
  where id = test_task;

  if not exists (
    select 1
    from public.pending_calendar_task_reminders(current_date)
    where task_id = test_task
  ) then
    raise exception 'Old snooze affected changed deadline';
  end if;

  insert into public.calendar_task_acknowledgments
    (user_id, task_id, due_date)
  values
    (fixture_owner, test_task, current_date - 1);

  if exists (
    select 1
    from public.pending_calendar_task_reminders(current_date)
    where task_id = test_task
  ) then
    raise exception 'Dismissed reminder still visible';
  end if;

  update public.tasks
  set due_date = current_date
  where id = test_task;

  update public.calendar_task_reminders
  set snoozed_until = null,
      snoozed_due_date = null
  where task_id = test_task;

  update public.tasks
  set status = 'completed'
  where id = test_task;

  if exists (
    select 1
    from public.pending_calendar_task_reminders(current_date)
    where task_id = test_task
  ) then
    raise exception 'Completed task reminder still visible';
  end if;

  raise notice 'Advanced reminder behavior passed';
end;
$$;

rollback;