begin;

alter table public.calendar_task_reminders
  add column snoozed_until timestamptz,
  add column snoozed_due_date date,
  add constraint reminder_snooze_pair check (
    (snoozed_until is null) = (snoozed_due_date is null)
  );

create or replace function public.pending_calendar_task_reminders(
  p_through date
)
returns table(task_id uuid, title text, due_date date)
language sql stable
set search_path = ''
as $$
  select t.id, t.title, t.due_date
  from public.tasks t
  join public.calendar_task_reminders r
    on (r.user_id, r.task_id) = (t.user_id, t.id)
  where t.user_id = (select auth.uid())
    and t.status = 'open'
    and t.due_date <= p_through
    and r.enabled
    and not (
      r.snoozed_due_date is not distinct from t.due_date
      and coalesce(r.snoozed_until > now(), false)
    )
    and not exists (
      select 1
      from public.calendar_task_acknowledgments a
      where (a.user_id, a.task_id, a.due_date)
        = (t.user_id, t.id, t.due_date)
    )
  order by t.due_date, t.id
  limit 101;
$$;

commit;