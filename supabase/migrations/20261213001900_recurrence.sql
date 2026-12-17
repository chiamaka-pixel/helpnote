begin;

create table public.task_recurrence_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  title text not null
    check (char_length(btrim(title)) between 1 and 180),
  description text not null default '',
  priority text not null default 'Normal'
    check (priority in ('Low', 'Normal', 'High')),
  starts_on date not null,
  ends_on date,
  frequency text not null
    check (frequency in ('daily', 'weekly', 'monthly')),
  repeat_interval integer not null default 1
    check (repeat_interval between 1 and 365),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  check (ends_on is null or ends_on >= starts_on)
);

create table public.shift_rotation_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  title text not null
    check (char_length(btrim(title)) between 1 and 180),
  time_zone text not null default 'Africa/Lagos',
  starts_at timestamptz not null,
  ends_at timestamptz,
  work_hours integer not null
    check (work_hours between 1 and 48),
  rest_hours integer not null
    check (rest_hours between 1 and 720),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  check (ends_at is null or ends_at >= starts_at)
);

alter table public.tasks
  add column recurrence_rule_id uuid,
  add column occurrence_on date,
  add constraint tasks_recurrence_owner_fk
    foreign key (user_id, recurrence_rule_id)
    references public.task_recurrence_rules(user_id, id)
    on delete restrict,
  add constraint tasks_recurrence_pair
    check (
      (recurrence_rule_id is null) =
      (occurrence_on is null)
    ),
  add constraint tasks_recurrence_occurrence_unique
    unique (user_id, recurrence_rule_id, occurrence_on);

alter table public.work_shifts
  add column rotation_rule_id uuid,
  add column occurrence_at timestamptz,
  add constraint shifts_rotation_owner_fk
    foreign key (user_id, rotation_rule_id)
    references public.shift_rotation_rules(user_id, id)
    on delete restrict,
  add constraint shifts_rotation_pair
    check (
      (rotation_rule_id is null) =
      (occurrence_at is null)
    ),
  add constraint shifts_rotation_occurrence_unique
    unique (user_id, rotation_rule_id, occurrence_at);

create table public.task_recurrence_exceptions (
  user_id uuid not null default auth.uid(),
  rule_id uuid not null,
  occurrence_on date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, rule_id, occurrence_on),
  foreign key (user_id, rule_id)
    references public.task_recurrence_rules(user_id, id)
    on delete cascade
);

create table public.shift_rotation_exceptions (
  user_id uuid not null default auth.uid(),
  rule_id uuid not null,
  occurrence_at timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (user_id, rule_id, occurrence_at),
  foreign key (user_id, rule_id)
    references public.shift_rotation_rules(user_id, id)
    on delete cascade
);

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
    execute format(
      'alter table public.%I enable row level security',
      relation_name
    );

    execute format(
      'revoke all on public.%I from public, anon',
      relation_name
    );

    execute format(
      'grant select, insert, update, delete
       on public.%I to authenticated',
      relation_name
    );

    execute format(
      'create policy recurrence_owner_access
       on public.%I for all to authenticated
       using (
         user_id = (select auth.uid())
         and (select auth.jwt())
           -> ''app_metadata'' -> ''helpnote_owner''
           = ''true''::jsonb
       )
       with check (
         user_id = (select auth.uid())
         and (select auth.jwt())
           -> ''app_metadata'' -> ''helpnote_owner''
           = ''true''::jsonb
       )',
      relation_name
    );
  end loop;
end;
$$;

create index task_recurrence_active_idx
  on public.task_recurrence_rules(user_id, starts_on)
  where archived_at is null;

create index shift_rotation_active_idx
  on public.shift_rotation_rules(user_id, starts_at)
  where archived_at is null;

commit;
