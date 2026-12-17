create table public.work_shifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  time_zone text not null check (char_length(time_zone) <= 100 and
    (time_zone = 'UTC' or time_zone ~ '^[A-Za-z][A-Za-z_0-9+-]*(/[A-Za-z_0-9+-]+)+$')),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  starts_on date generated always as (timezone(time_zone, starts_at)::date) stored,
  ends_on date generated always as ((timezone(time_zone, ends_at) - interval '1 microsecond')::date) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (isfinite(starts_at) and isfinite(ends_at) and ends_at > starts_at and ends_at - starts_at <= interval '48 hours'),
  check (starts_on >= date '0001-01-01' and ends_on <= date '9999-12-31')
);
create index work_shifts_owner_date on public.work_shifts (user_id, starts_on, id);
create trigger work_shifts_touch before update on public.work_shifts
  for each row execute function public.helpnote_touch_updated_at();
alter table public.work_shifts enable row level security;
revoke all on public.work_shifts from public, anon, authenticated;
grant select, insert, update, delete on public.work_shifts to authenticated;
create policy work_shifts_owner on public.work_shifts for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);
