begin;

do $$
declare
  fixture_owner uuid;
  task_rule uuid;
  shift_rule uuid;
  generated_task uuid;
begin
  select user_id into fixture_owner
  from public.projects limit 1;

  if fixture_owner is null then
    raise exception 'Fixture owner missing';
  end if;

  insert into public.task_recurrence_rules
    (user_id, title, starts_on, frequency)
  values
    (fixture_owner, 'Lifecycle test', current_date, 'daily')
  returning id into task_rule;

  insert into public.tasks
    (user_id, title, due_date, status,
     recurrence_rule_id, occurrence_on)
  values
    (fixture_owner, 'Completed occurrence', current_date,
     'completed', task_rule, current_date)
  returning id into generated_task;

  update public.task_recurrence_rules
  set paused_at = now()
  where id = task_rule;

  if exists (
    select 1 from public.task_recurrence_rules
    where id = task_rule
      and paused_at is null
      and archived_at is null
  ) then
    raise exception 'Paused rule classified as active';
  end if;

  update public.task_recurrence_rules
  set paused_at = null
  where id = task_rule;

  update public.task_recurrence_rules
  set title = 'Edited recurrence',
      frequency = 'weekly',
      repeat_interval = 2
  where id = task_rule;

  if not exists (
    select 1 from public.tasks
    where id = generated_task
      and title = 'Completed occurrence'
      and status = 'completed'
      and recurrence_rule_id = task_rule
  ) then
    raise exception 'Existing task was changed';
  end if;

  update public.task_recurrence_rules
  set archived_at = now(), paused_at = now()
  where id = task_rule;

  update public.task_recurrence_rules
  set archived_at = null
  where id = task_rule;

  if not exists (
    select 1 from public.task_recurrence_rules
    where id = task_rule
      and archived_at is null
      and paused_at is not null
  ) then
    raise exception 'Restored rule must remain paused';
  end if;

  insert into public.shift_rotation_rules
    (user_id, title, starts_at, work_hours, rest_hours)
  values
    (fixture_owner, 'Rotation lifecycle test', now(), 48, 96)
  returning id into shift_rule;

  update public.shift_rotation_rules
  set paused_at = now(), archived_at = now()
  where id = shift_rule;

  update public.shift_rotation_rules
  set archived_at = null,
      work_hours = 24,
      rest_hours = 48
  where id = shift_rule;

  if not exists (
    select 1 from public.shift_rotation_rules
    where id = shift_rule
      and paused_at is not null
      and archived_at is null
      and work_hours = 24
      and rest_hours = 48
  ) then
    raise exception 'Rotation lifecycle failed';
  end if;

  raise notice 'Recurrence lifecycle checks passed';
end;
$$;

rollback;