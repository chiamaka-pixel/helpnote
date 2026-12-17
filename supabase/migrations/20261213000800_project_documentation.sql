-- The note remains canonical and can be referenced by more than one project.
alter table public.notes add constraint notes_owner_identity unique (user_id, id);

create table public.project_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid not null,
  kind text not null constraint project_entries_kind check (kind in ('overview','research','requirement')),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  body text not null default '' check (char_length(body) <= 12000),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object' and octet_length(details::text) <= 150000),
  note_id uuid,
  task_id uuid,
  milestone_id uuid,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, project_id, id),
  foreign key (user_id, project_id) references public.projects (user_id, id) on delete restrict,
  foreign key (user_id, note_id) references public.notes (user_id, id) on delete set null (note_id),
  foreign key (user_id, project_id, task_id) references public.tasks (user_id, project_id, id) on delete set null (task_id),
  foreign key (user_id, project_id, milestone_id) references public.project_milestones (user_id, project_id, id) on delete set null (milestone_id),
  check (kind <> 'research' or coalesce(details->>'evidence','') in ('verified','observation','assumption','hypothesis','unverified')),
  check (kind <> 'requirement' or coalesce(details->>'status','') in ('proposed','approved','in_progress','complete','deferred')),
  search_document tsvector generated always as (
    to_tsvector('pg_catalog.simple'::regconfig, title || ' ' || body) ||
    jsonb_to_tsvector('pg_catalog.simple'::regconfig, details, '["string"]'::jsonb)
  ) stored
);
create index project_entries_scope on public.project_entries (user_id, project_id, kind, archived_at, updated_at desc, id);
create index project_entries_note on public.project_entries (user_id, note_id) where note_id is not null;
create index project_entries_task on public.project_entries (user_id, project_id, task_id) where task_id is not null;
create index project_entries_milestone on public.project_entries (user_id, project_id, milestone_id) where milestone_id is not null;
create index project_entries_search on public.project_entries using gin (search_document);

create trigger project_entries_touch before update on public.project_entries
  for each row execute function public.helpnote_touch_updated_at();

alter table public.project_entries enable row level security;
revoke all on public.project_entries from public, anon, authenticated;
grant select, insert, update on public.project_entries to authenticated;
create policy project_entries_owner on public.project_entries for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
