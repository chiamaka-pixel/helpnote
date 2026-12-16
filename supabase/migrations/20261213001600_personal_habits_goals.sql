create table public.personal_habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  starts_on date not null,
  weekdays smallint[] not null check (
    cardinality(weekdays) between 1 and 7 and weekdays <@ array[1,2,3,4,5,6,7]::smallint[]
  ),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.personal_habit_days (
  user_id uuid not null default auth.uid(),
  habit_id uuid not null,
  day date not null,
  outcome text not null check (outcome in ('done','skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, habit_id, day),
  foreign key (user_id, habit_id) references public.personal_habits (user_id, id) on delete cascade
);

create table public.personal_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  description text not null default '' check (char_length(description) <= 4000),
  success_criteria text not null default '' check (char_length(success_criteria) <= 2000),
  progress_notes text not null default '' check (char_length(progress_notes) <= 4000),
  status text not null default 'active' check (status in ('active','paused','completed')),
  priority text not null default 'Normal' check (priority in ('Low','Normal','High')),
  starts_on date,
  target_on date check (target_on >= starts_on),
  completed_on date check ((status = 'completed') = (completed_on is not null)),
  task_id uuid,
  milestone_id uuid,
  milestone_project_id uuid,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, task_id) references public.tasks (user_id, id) on delete set null (task_id),
  check ((milestone_id is null) = (milestone_project_id is null)),
  foreign key (user_id, milestone_project_id, milestone_id)
    references public.project_milestones (user_id, project_id, id) on delete set null (milestone_project_id, milestone_id)
);

create index personal_habits_archive_title on public.personal_habits(user_id, archived_at, title, id);
create index personal_goals_archive_target on public.personal_goals(user_id, archived_at, target_on, id);
create index personal_goals_task on public.personal_goals(user_id, task_id) where task_id is not null;
create index personal_goals_milestone on public.personal_goals(user_id, milestone_id) where milestone_id is not null;

create trigger personal_habits_touch before update on public.personal_habits
  for each row execute function public.helpnote_touch_updated_at();
create trigger personal_habit_days_touch before update on public.personal_habit_days
  for each row execute function public.helpnote_touch_updated_at();
create trigger personal_goals_touch before update on public.personal_goals
  for each row execute function public.helpnote_touch_updated_at();

create function public.helpnote_validate_habit_day() returns trigger
language plpgsql set search_path = '' as $$
declare
  selected public.personal_habits%rowtype;
  owner_zone text;
begin
  select * into selected from public.personal_habits
    where user_id = new.user_id and id = new.habit_id for share;
  select time_zone into owner_zone from public.user_settings where user_id = new.user_id;
  if owner_zone is null or not exists (select 1 from pg_catalog.pg_timezone_names where name = owner_zone) then
    owner_zone := 'Africa/Lagos';
  end if;
  if selected.id is null or selected.archived_at is not null
    or new.day < selected.starts_on or new.day > (now() at time zone owner_zone)::date
    or not extract(isodow from new.day)::smallint = any(selected.weekdays) then
    raise exception 'Choose a scheduled day up to today for an active habit.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger personal_habit_days_validate before insert or update on public.personal_habit_days
  for each row execute function public.helpnote_validate_habit_day();

create function public.helpnote_preserve_habit_schedule() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.starts_on is distinct from old.starts_on or new.weekdays is distinct from old.weekdays)
    and exists (select 1 from public.personal_habit_days where user_id = old.user_id and habit_id = old.id) then
    raise exception 'Archive this habit and start a new schedule to preserve its history.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger personal_habits_schedule before update on public.personal_habits
  for each row execute function public.helpnote_preserve_habit_schedule();

revoke execute on function public.helpnote_validate_habit_day() from public, anon, authenticated;
revoke execute on function public.helpnote_preserve_habit_schedule() from public, anon, authenticated;

alter table public.personal_habits enable row level security;
alter table public.personal_habit_days enable row level security;
alter table public.personal_goals enable row level security;
revoke all on public.personal_habits, public.personal_habit_days, public.personal_goals from public, anon, authenticated;
grant select, insert, update on public.personal_habits, public.personal_habit_days, public.personal_goals to authenticated;
grant delete on public.personal_habit_days to authenticated;

create policy personal_habits_owner on public.personal_habits for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner') = 'true'::jsonb);
create policy personal_habit_days_owner on public.personal_habit_days for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner') = 'true'::jsonb);
create policy personal_goals_owner on public.personal_goals for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner') = 'true'::jsonb);
