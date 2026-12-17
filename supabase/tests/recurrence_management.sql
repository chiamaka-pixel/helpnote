begin;

do $$
declare
  owner_id uuid;
  task_rule uuid;
  shift_rule uuid;
  task_id uuid;
  shift_id uuid;
begin
  select user_id into owner_id
  from public.projects limit 1;

  if owner_id is null then
    raise exception 'Fixture owner not found';
  end if;

  insert into public.task_recurrence_rules
    (user_id, title, starts_on, frequency)
  values
    (owner_id, 'Exception test task', current_date, 'daily')
  returning id into task_rule;

  insert into public.tasks
    (user_id, title, due_date, recurrence_rule_id, occurrence_on)
  values
    (owner_id, 'Exception test task', current_date, task_rule, current_date)
  returning id into task_id;

  delete from public.tasks where id = task_id;

  if not exists (
    select 1 from public.task_recurrence_exceptions
    where user_id = owner_id
      and rule_id = task_rule
      and occurrence_on = current_date
  ) then
    raise exception 'Task deletion exception missing';
  end if;

  insert into public.shift_rotation_rules
    (user_id, title, starts_at, work_hours, rest_hours)
  values
    (owner_id, 'Exception test rotation', now(), 48, 96)
  returning id into shift_rule;

  insert into public.work_shifts
    (user_id, title, time_zone, starts_at, ends_at,
     rotation_rule_id, occurrence_at)
  values
    (owner_id, 'Exception test shift', 'Africa/Lagos',
     now(), now() + interval '48 hours', shift_rule, now())
  returning id into shift_id;

  delete from public.work_shifts where id = shift_id;

  if not exists (
    select 1 from public.shift_rotation_exceptions
    where user_id = owner_id
      and rule_id = shift_rule
      and occurrence_at = now()
  ) then
    raise exception 'Shift deletion exception missing';
  end if;
end;
$$;

rollback;