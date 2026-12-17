begin;

create function public.remember_deleted_task_occurrence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.recurrence_rule_id is not null then
    insert into public.task_recurrence_exceptions (
      user_id, rule_id, occurrence_on
    )
    values (
      old.user_id,
      old.recurrence_rule_id,
      old.occurrence_on
    )
    on conflict do nothing;
  end if;

  return old;
end;
$$;

create function public.remember_deleted_shift_occurrence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.rotation_rule_id is not null then
    insert into public.shift_rotation_exceptions (
      user_id, rule_id, occurrence_at
    )
    values (
      old.user_id,
      old.rotation_rule_id,
      old.occurrence_at
    )
    on conflict do nothing;
  end if;

  return old;
end;
$$;

create trigger remember_task_occurrence
before delete on public.tasks
for each row
execute function public.remember_deleted_task_occurrence();

create trigger remember_shift_occurrence
before delete on public.work_shifts
for each row
execute function public.remember_deleted_shift_occurrence();

commit;