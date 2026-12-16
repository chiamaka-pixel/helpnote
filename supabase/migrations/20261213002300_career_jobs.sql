begin;

create table public.job_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  name text not null
    check (char_length(btrim(name)) between 1 and 120),
  description text not null default '',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);

create unique index job_categories_owner_name
  on public.job_categories (user_id, lower(btrim(name)));

create table public.job_opportunities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  organization_id uuid,
  contact_id uuid,
  category_id uuid,
  title text not null
    check (char_length(btrim(title)) between 1 and 180),
  company_name text not null default '',
  description text not null default '',
  location text not null default '',
  industry text not null default '',
  employment_type text not null default '',
  seniority text not null default '',
  work_mode text not null default 'unspecified'
    check (work_mode in
      ('unspecified','onsite','remote','hybrid')),
  requirements text not null default '',
  benefits text not null default '',
  source text not null default '',
  source_url text not null default ''
    check (source_url = '' or source_url ~ '^https?://'),
  application_url text not null default ''
    check (application_url = '' or application_url ~ '^https?://'),
  discovered_on date,
  verified_on date,
  deadline date,
  salary_min numeric(14,2),
  salary_max numeric(14,2),
  currency text not null default 'NGN'
    check (currency ~ '^[A-Z]{3}$'),
  salary_frequency text not null default 'unspecified'
    check (salary_frequency in
      ('unspecified','hourly','daily','weekly',
       'monthly','yearly','contract')),
  notes text not null default '',
  status text not null default 'saved'
    check (status in
      ('saved','interested','not_interested','closed')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_document tsvector generated always as (
    to_tsvector('simple',
      title || ' ' || company_name || ' ' ||
      location || ' ' || industry || ' ' || description)
  ) stored,
  unique (user_id, id),
  foreign key (user_id, organization_id)
    references public.organizations(user_id,id),
  foreign key (user_id, contact_id)
    references public.professional_contacts(user_id,id),
  foreign key (user_id, category_id)
    references public.job_categories(user_id,id),
  check (salary_min is null or salary_min >= 0),
  check (salary_max is null or salary_max >= 0),
  check (salary_min is null or salary_max is null
    or salary_min <= salary_max)
);

create table public.job_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  opportunity_id uuid,
  organization_id uuid,
  contact_id uuid,
  category_id uuid,
  title text not null
    check (char_length(btrim(title)) between 1 and 180),
  company_name text not null default '',
  method text not null default '',
  reference text not null default '',
  status text not null default 'preparing'
    check (status in (
      'preparing','applied','awaiting_response',
      'shortlisted','interview','assessment',
      'offer_received','accepted','employer_rejected',
      'withdrawn','offer_declined','position_closed'
    )),
  applied_on date,
  response_on date,
  follow_up_on date,
  expected_salary numeric(14,2)
    check (expected_salary is null or expected_salary >= 0),
  currency text not null default 'NGN'
    check (currency ~ '^[A-Z]{3}$'),
  notes text not null default '',
  feedback text not null default '',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id,id),
  foreign key (user_id, opportunity_id)
    references public.job_opportunities(user_id,id),
  foreign key (user_id, organization_id)
    references public.organizations(user_id,id),
  foreign key (user_id, contact_id)
    references public.professional_contacts(user_id,id),
  foreign key (user_id, category_id)
    references public.job_categories(user_id,id)
);

create table public.job_application_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  application_id uuid not null,
  previous_status text,
  new_status text not null,
  created_at timestamptz not null default now(),
  foreign key (user_id, application_id)
    references public.job_applications(user_id,id)
    on delete cascade
);

create table public.job_outreach (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  application_id uuid,
  opportunity_id uuid,
  organization_id uuid,
  contact_id uuid,
  subject text not null
    check (char_length(btrim(subject)) between 1 and 180),
  channel text not null default '',
  direction text not null default 'outbound'
    check (direction in ('outbound','inbound')),
  message text not null default '',
  outcome text not null default '',
  occurred_on date not null,
  follow_up_on date,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id,id),
  foreign key (user_id, application_id)
    references public.job_applications(user_id,id),
  foreign key (user_id, opportunity_id)
    references public.job_opportunities(user_id,id),
  foreign key (user_id, organization_id)
    references public.organizations(user_id,id),
  foreign key (user_id, contact_id)
    references public.professional_contacts(user_id,id)
);

create table public.job_interviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users(id) on delete cascade,
  application_id uuid not null,
  title text not null
    check (char_length(btrim(title)) between 1 and 180),
  kind text not null default 'interview'
    check (kind in ('interview','assessment')),
  scheduled_at timestamptz,
  location text not null default '',
  meeting_url text not null default ''
    check (meeting_url = '' or meeting_url ~ '^https?://'),
  status text not null default 'scheduled'
    check (status in
      ('scheduled','completed','cancelled','rescheduled','missed')),
  preparation text not null default '',
  feedback text not null default '',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id,id),
  foreign key (user_id, application_id)
    references public.job_applications(user_id,id)
);

create index job_opportunities_search
  on public.job_opportunities using gin(search_document);

create index job_opportunities_owner_status
  on public.job_opportunities(user_id,status,updated_at desc);

create index job_opportunities_deadline
  on public.job_opportunities(user_id,deadline)
  where archived_at is null;

create index job_applications_owner_status
  on public.job_applications(user_id,status,updated_at desc);

create index job_applications_follow_up
  on public.job_applications(user_id,follow_up_on)
  where archived_at is null;

create index job_history_application
  on public.job_application_history(user_id,application_id,created_at);

create index job_outreach_application
  on public.job_outreach(user_id,application_id,occurred_on);

create index job_interviews_schedule
  on public.job_interviews(user_id,scheduled_at)
  where archived_at is null;

do $$
declare
  relation text;
begin
  foreach relation in array array[
    'job_categories',
    'job_opportunities',
    'job_applications',
    'job_outreach',
    'job_interviews'
  ]
  loop
    execute format(
      'alter table public.%I enable row level security',
      relation
    );

    execute format(
      'revoke all on public.%I from public, anon, authenticated',
      relation
    );

    execute format(
      'grant select, insert, update on public.%I to authenticated',
      relation
    );

    execute format(
      'create policy owner_access on public.%I
       for all to authenticated
       using (
         user_id = (select auth.uid())
         and (select auth.jwt() -> ''app_metadata''
           -> ''helpnote_owner'') = ''true''::jsonb
       )
       with check (
         user_id = (select auth.uid())
         and (select auth.jwt() -> ''app_metadata''
           -> ''helpnote_owner'') = ''true''::jsonb
       )',
      relation
    );

    execute format(
      'create trigger touch_updated_at before update
       on public.%I for each row execute function
       public.helpnote_touch_updated_at()',
      relation
    );
  end loop;
end $$;

alter table public.job_application_history
  enable row level security;

revoke all on public.job_application_history
  from public, anon, authenticated;

grant select on public.job_application_history
  to authenticated;

create policy job_history_owner_read
  on public.job_application_history
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata'
      -> 'helpnote_owner') = 'true'::jsonb
  );

create function public.helpnote_log_job_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.job_application_history
      (user_id, application_id, previous_status, new_status)
    values (new.user_id,new.id,null,new.status);
  elsif old.status is distinct from new.status then
    insert into public.job_application_history
      (user_id, application_id, previous_status, new_status)
    values (new.user_id,new.id,old.status,new.status);
  end if;

  return new;
end;
$$;

revoke all on function public.helpnote_log_job_status()
  from public, anon, authenticated;

create trigger job_application_status_history
  after insert or update of status
  on public.job_applications
  for each row
  execute function public.helpnote_log_job_status();

commit;