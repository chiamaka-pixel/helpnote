create table public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  description text not null default '' check (char_length(description) <= 12000),
  status text not null default 'not_started' check (status in ('not_started','in_progress','blocked','completed','cancelled')),
  priority text not null default 'Normal' check (priority in ('Low','Normal','High')),
  phase text check (phase is null or char_length(btrim(phase)) between 1 and 120),
  start_date date,
  target_date date,
  completed_on date,
  position integer not null default 0 check (position between 0 and 1000000),
  criteria text not null default '' check (char_length(criteria) <= 12000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, project_id, id),
  foreign key (user_id, project_id) references public.projects (user_id, id) on delete restrict,
  check (target_date >= start_date),
  check ((status = 'completed') = (completed_on is not null))
);

create index project_milestones_order on public.project_milestones (user_id, project_id, position, id);
create index project_milestones_due on public.project_milestones (user_id, project_id, target_date)
  where archived_at is null and status not in ('completed','cancelled');

create trigger project_milestones_touch before update on public.project_milestones
  for each row execute function public.helpnote_touch_updated_at();

alter table public.project_milestones enable row level security;
revoke all on public.project_milestones from public, anon, authenticated;
grant select, insert, update on public.project_milestones to authenticated;
create policy project_milestones_owner on public.project_milestones for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create function public.project_milestone_progress(p_project uuid)
returns table (completed integer, total integer)
language sql stable security invoker set search_path = '' as $$
  select count(*) filter (where m.status = 'completed')::integer, count(*)::integer
  from public.project_milestones m
  where m.user_id = (select auth.uid()) and m.project_id = p_project
    and m.archived_at is null and m.status <> 'cancelled'
$$;
revoke execute on function public.project_milestone_progress(uuid) from public, anon, authenticated;
grant execute on function public.project_milestone_progress(uuid) to authenticated;
