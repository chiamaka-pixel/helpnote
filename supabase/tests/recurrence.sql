begin;

do $$
declare
  relation_name text;
begin
  foreach relation_name in array array[
    'task_recurrence_rules',
    'shift_rotation_rules',
    'task_recurrence_exceptions',
    'shift_rotation_exceptions'
  ]
  loop
    if to_regclass('public.' || relation_name) is null then
      raise exception 'Missing recurrence table: %', relation_name;
    end if;

    if not exists (
      select 1
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relname = relation_name
        and c.relrowsecurity
    ) then
      raise exception 'RLS disabled on %', relation_name;
    end if;

    if has_table_privilege(
      'anon',
      'public.' || relation_name,
      'SELECT'
    ) then
      raise exception 'Anonymous access on %', relation_name;
    end if;

    if not exists (
      select 1
      from pg_policies
      where schemaname = 'public'
        and tablename = relation_name
        and policyname = 'recurrence_owner_access'
    ) then
      raise exception 'Missing owner policy on %', relation_name;
    end if;
  end loop;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'tasks_recurrence_occurrence_unique'
      and conrelid = 'public.tasks'::regclass
      and contype = 'u'
  ) then
    raise exception 'Missing task occurrence uniqueness';
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'shifts_rotation_occurrence_unique'
      and conrelid = 'public.work_shifts'::regclass
      and contype = 'u'
  ) then
    raise exception 'Missing shift occurrence uniqueness';
  end if;

  if exists (
    select 1 from public.tasks
    where recurrence_rule_id is not null
       or occurrence_on is not null
  ) then
    raise exception 'Existing tasks unexpectedly modified';
  end if;

  if exists (
    select 1 from public.work_shifts
    where rotation_rule_id is not null
       or occurrence_at is not null
  ) then
    raise exception 'Existing shifts unexpectedly modified';
  end if;
end;
$$;

rollback;
