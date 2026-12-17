create table public.calendar_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  event_date date not null check (event_date between date '0001-01-01' and date '9999-12-31'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index calendar_entries_owner_date on public.calendar_entries (user_id, event_date, id);
create trigger calendar_entries_touch before update on public.calendar_entries
  for each row execute function public.helpnote_touch_updated_at();
alter table public.calendar_entries enable row level security;
revoke all on public.calendar_entries from public, anon, authenticated;
grant select, insert, update, delete on public.calendar_entries to authenticated;
create policy calendar_entries_owner on public.calendar_entries for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create table public.calendar_task_reminders (
  user_id uuid not null default auth.uid(),
  task_id uuid not null,
  enabled boolean not null default true,
  primary key (user_id, task_id),
  foreign key (user_id, task_id) references public.tasks (user_id, id) on delete cascade
);
alter table public.calendar_task_reminders enable row level security;
revoke all on public.calendar_task_reminders from public, anon, authenticated;
grant select, insert, update on public.calendar_task_reminders to authenticated;
create policy calendar_task_reminders_owner on public.calendar_task_reminders for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create table public.calendar_task_acknowledgments (
  user_id uuid not null default auth.uid(),
  task_id uuid not null,
  due_date date not null,
  acknowledged_at timestamptz not null default now(),
  primary key (user_id, task_id, due_date),
  foreign key (user_id, task_id) references public.calendar_task_reminders (user_id, task_id) on delete cascade
);
alter table public.calendar_task_acknowledgments enable row level security;
revoke all on public.calendar_task_acknowledgments from public, anon, authenticated;
grant select, insert on public.calendar_task_acknowledgments to authenticated;
create policy calendar_task_acknowledgments_owner on public.calendar_task_acknowledgments for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (
    user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb
    and exists (
      select 1 from public.tasks t
      join public.calendar_task_reminders r on (r.user_id, r.task_id) = (t.user_id, t.id)
      where (t.user_id, t.id, t.due_date) = (calendar_task_acknowledgments.user_id, calendar_task_acknowledgments.task_id, calendar_task_acknowledgments.due_date)
        and t.status = 'open' and r.enabled
    )
  );

create function public.pending_calendar_task_reminders(p_through date)
returns table(task_id uuid, title text, due_date date)
language sql stable
set search_path = ''
as $$
  select t.id, t.title, t.due_date
  from public.tasks t join public.calendar_task_reminders r on (r.user_id, r.task_id) = (t.user_id, t.id)
  where t.user_id = (select auth.uid()) and t.status = 'open' and t.due_date <= p_through and r.enabled
    and not exists (
      select 1 from public.calendar_task_acknowledgments a
      where (a.user_id, a.task_id, a.due_date) = (t.user_id, t.id, t.due_date)
    )
  order by t.due_date, t.id
  limit 101;
$$;
revoke all on function public.pending_calendar_task_reminders(date) from public, anon, authenticated;
grant execute on function public.pending_calendar_task_reminders(date) to authenticated;
