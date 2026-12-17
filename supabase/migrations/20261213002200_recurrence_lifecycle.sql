begin;

alter table public.task_recurrence_rules
  add column paused_at timestamptz;

alter table public.shift_rotation_rules
  add column paused_at timestamptz;

update public.task_recurrence_rules
set paused_at = archived_at, archived_at = null
where archived_at is not null;

update public.shift_rotation_rules
set paused_at = archived_at, archived_at = null
where archived_at is not null;

commit;