create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  unique (user_id, name)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null default '',
  status text not null default 'Active' check (status in ('Active', 'On hold', 'Completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid,
  project_id uuid,
  title text not null default '' check (char_length(title) <= 180),
  document jsonb check (document is null or
    (jsonb_typeof(document) = 'object' and (document ->> 'type') is not distinct from 'doc')),
  plain_text text not null default '',
  pinned boolean not null default false,
  revision bigint not null default 0,
  save_token uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, category_id) references public.categories (user_id, id) on delete set null (category_id),
  foreign key (user_id, project_id) references public.projects (user_id, id) on delete set null (project_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  due_date date,
  priority text not null default 'Normal' check (priority in ('Low', 'Normal', 'High')),
  status text not null default 'open' check (status in ('open', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, project_id) references public.projects (user_id, id) on delete set null (project_id)
);

create table public.recordings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  storage_path text generated always as (user_id::text || '/' || id::text) stored unique,
  mime_type text not null check (mime_type in ('audio/webm', 'audio/mp4', 'audio/ogg')),
  bytes integer not null check (bytes between 1 and 26214400),
  duration_ms integer not null check (duration_ms >= 0),
  status text not null default 'uploading' check (status in ('uploading', 'ready', 'deleting')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create table public.transcripts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recording_id uuid not null,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, recording_id),
  foreign key (user_id, recording_id) references public.recordings (user_id, id) on delete cascade
);

create table public.user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  theme text check (theme in ('dark', 'light', 'system')),
  time_zone text check (char_length(time_zone) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notes_owner_recent on public.notes (user_id, updated_at desc);
create index notes_owner_project on public.notes (user_id, project_id);
create index notes_owner_category on public.notes (user_id, category_id);
create index tasks_owner_due on public.tasks (user_id, status, due_date);
create index tasks_owner_project on public.tasks (user_id, project_id);
create index projects_owner_recent on public.projects (user_id, created_at desc);
create index recordings_owner_recent on public.recordings (user_id, created_at desc);

create function public.helpnote_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.clock_timestamp();
  return new;
end;
$$;

create function public.helpnote_increment_note_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.revision := old.revision + 1;
  return new;
end;
$$;

revoke all on function public.helpnote_touch_updated_at() from public, anon, authenticated;
revoke all on function public.helpnote_increment_note_revision() from public, anon, authenticated;

create trigger increment_note_revision before update on public.notes
for each row execute function public.helpnote_increment_note_revision();

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;

create policy profiles_select on public.profiles for select to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy profiles_insert on public.profiles for insert to authenticated with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy profiles_update on public.profiles for update to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb) with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy profiles_delete on public.profiles for delete to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create trigger touch_updated_at before update on public.profiles
for each row execute function public.helpnote_touch_updated_at();

alter table public.categories enable row level security;
revoke all on public.categories from public, anon, authenticated;
grant select, insert, update, delete on public.categories to authenticated;

create policy categories_select on public.categories for select to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy categories_insert on public.categories for insert to authenticated with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy categories_update on public.categories for update to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb) with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy categories_delete on public.categories for delete to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create trigger touch_updated_at before update on public.categories
for each row execute function public.helpnote_touch_updated_at();

alter table public.notes enable row level security;
revoke all on public.notes from public, anon, authenticated;
grant select, insert, update, delete on public.notes to authenticated;

create policy notes_select on public.notes for select to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy notes_insert on public.notes for insert to authenticated with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy notes_update on public.notes for update to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb) with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy notes_delete on public.notes for delete to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create trigger touch_updated_at before update on public.notes
for each row execute function public.helpnote_touch_updated_at();

alter table public.tasks enable row level security;
revoke all on public.tasks from public, anon, authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

create policy tasks_select on public.tasks for select to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy tasks_insert on public.tasks for insert to authenticated with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy tasks_update on public.tasks for update to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb) with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy tasks_delete on public.tasks for delete to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create trigger touch_updated_at before update on public.tasks
for each row execute function public.helpnote_touch_updated_at();

alter table public.projects enable row level security;
revoke all on public.projects from public, anon, authenticated;
grant select, insert, update, delete on public.projects to authenticated;

create policy projects_select on public.projects for select to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy projects_insert on public.projects for insert to authenticated with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy projects_update on public.projects for update to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb) with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy projects_delete on public.projects for delete to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create trigger touch_updated_at before update on public.projects
for each row execute function public.helpnote_touch_updated_at();

alter table public.recordings enable row level security;
revoke all on public.recordings from public, anon, authenticated;
grant select, insert, update, delete on public.recordings to authenticated;

create policy recordings_select on public.recordings for select to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy recordings_insert on public.recordings for insert to authenticated with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy recordings_update on public.recordings for update to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb) with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy recordings_delete on public.recordings for delete to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create trigger touch_updated_at before update on public.recordings
for each row execute function public.helpnote_touch_updated_at();

alter table public.transcripts enable row level security;
revoke all on public.transcripts from public, anon, authenticated;
grant select, insert, update, delete on public.transcripts to authenticated;

create policy transcripts_select on public.transcripts for select to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy transcripts_insert on public.transcripts for insert to authenticated with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy transcripts_update on public.transcripts for update to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb) with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy transcripts_delete on public.transcripts for delete to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create trigger touch_updated_at before update on public.transcripts
for each row execute function public.helpnote_touch_updated_at();

alter table public.user_settings enable row level security;
revoke all on public.user_settings from public, anon, authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;

create policy user_settings_select on public.user_settings for select to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy user_settings_insert on public.user_settings for insert to authenticated with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy user_settings_update on public.user_settings for update to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb) with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
create policy user_settings_delete on public.user_settings for delete to authenticated using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create trigger touch_updated_at before update on public.user_settings
for each row execute function public.helpnote_touch_updated_at();
