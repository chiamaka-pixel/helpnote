begin;

create table public.career_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  event_type text not null default 'hackathon' check (event_type in ('hackathon','conference','meetup','workshop','bootcamp','coding_competition','startup_event','webinar','career_fair','fellowship','mentorship','scholarship','community_programme','other')),
  organizer_id uuid,
  organizer_name text not null default '' check (char_length(organizer_name)<=200),
  description text not null default '' check (char_length(description)<=8000),
  official_url text not null default '' check (char_length(official_url)<=1000 and (official_url='' or official_url ~ '^https?://')),
  registration_url text not null default '' check (char_length(registration_url)<=1000 and (registration_url='' or registration_url ~ '^https?://')),
  source_url text not null default '' check (char_length(source_url)<=1000 and (source_url='' or source_url ~ '^https?://')),
  discovered_on date,
  verified_on date,
  verification text not null default 'unverified' check (verification in ('unverified','owner_verified')),
  organizer_status text not null default 'unknown' check (organizer_status in ('unknown','announced','confirmed','postponed','cancelled','ended')),
  participation text not null default 'discovered' check (participation in ('discovered','interested','preparing','applied','registered','accepted','waitlisted','attended','not_attended','rejected','cancelled')),
  registration_status text not null default 'unknown' check (registration_status in ('unknown','open','closed','application_required','invitation_only')),
  country text not null default 'Nigeria' check (char_length(country)<=100),
  state_region text not null default '' check (char_length(state_region)<=100),
  city text not null default '' check (char_length(city)<=100),
  venue text not null default '' check (char_length(venue)<=300),
  event_format text not null default 'unknown' check (event_format in ('unknown','physical','virtual','hybrid')),
  time_zone text not null default 'Africa/Lagos' check (char_length(time_zone) between 1 and 100),
  starts_on date,
  ends_on date,
  starts_time time,
  ends_time time,
  registration_deadline date,
  submission_deadline date,
  eligibility text not null default '' check (char_length(eligibility)<=6000),
  skills_stack text not null default '' check (char_length(skills_stack)<=2000),
  tags text not null default '' check (char_length(tags)<=500),
  participation_mode text not null default 'unknown' check (participation_mode in ('unknown','individual','team','either')),
  team_size text not null default '' check (char_length(team_size)<=100),
  price_kind text not null default 'unknown' check (price_kind in ('unknown','free','paid')),
  ticket_cost numeric(14,2) check (ticket_cost>=0),
  transport_cost numeric(14,2) check (transport_cost>=0),
  other_cost numeric(14,2) check (other_cost>=0),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  confirmation text not null default '' check (char_length(confirmation)<=2000),
  project_id uuid,
  team_name text not null default '' check (char_length(team_name)<=180),
  challenge text not null default '' check (char_length(challenge)<=8000),
  requirements text not null default '' check (char_length(requirements)<=8000),
  project_idea text not null default '' check (char_length(project_idea)<=8000),
  pitch_notes text not null default '' check (char_length(pitch_notes)<=8000),
  repository_url text not null default '' check (char_length(repository_url)<=1000 and (repository_url='' or repository_url ~ '^https?://')),
  demo_url text not null default '' check (char_length(demo_url)<=1000 and (demo_url='' or demo_url ~ '^https?://')),
  submission_url text not null default '' check (char_length(submission_url)<=1000 and (submission_url='' or submission_url ~ '^https?://')),
  outcome text not null default '' check (char_length(outcome)<=5000),
  prize_details text not null default '' check (char_length(prize_details)<=3000),
  certificate_details text not null default '' check (char_length(certificate_details)<=3000),
  notes text not null default '' check (char_length(notes)<=10000),
  resources text not null default '' check (char_length(resources)<=8000),
  review text not null default '' check (char_length(review)<=10000),
  next_actions text not null default '' check (char_length(next_actions)<=5000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_on is null or ends_on is null or ends_on>=starts_on),
  check (starts_time is null or starts_on is not null),
  check (ends_time is null or ends_on is not null),
  check (starts_on is distinct from ends_on or starts_time is null or ends_time is null or ends_time>=starts_time),
  check (verification<>'owner_verified' or verified_on is not null),
  check ((price_kind='unknown' and ticket_cost is null) or (price_kind='free' and coalesce(ticket_cost,0)=0) or (price_kind='paid' and (ticket_cost is null or ticket_cost>0))),
  unique(user_id,id),
  foreign key(user_id,organizer_id) references public.organizations(user_id,id) on delete set null (organizer_id),
  foreign key(user_id,project_id) references public.projects(user_id,id) on delete set null (project_id)
);

create table public.career_event_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_id uuid not null,
  from_status text,
  to_status text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(user_id,event_id) references public.career_events(user_id,id) on delete cascade
);
create table public.career_event_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_id uuid not null,
  contact_id uuid not null,
  team_role text not null default '' check (char_length(team_role)<=180),
  responsibilities text not null default '' check (char_length(responsibilities)<=4000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,event_id,contact_id),
  foreign key(user_id,event_id) references public.career_events(user_id,id) on delete cascade,
  foreign key(user_id,contact_id) references public.professional_contacts(user_id,id) on delete restrict
);
create table public.career_event_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_id uuid not null,
  task_id uuid not null,
  purpose text not null check (purpose in ('registration','attendance','submission')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,event_id,purpose),
  unique(user_id,task_id),
  foreign key(user_id,event_id) references public.career_events(user_id,id) on delete cascade,
  foreign key(user_id,task_id) references public.tasks(user_id,id) on delete cascade
);
create table public.career_event_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 180),
  url text not null check (char_length(url) between 1 and 1000 and url ~ '^https?://'),
  category text not null default '' check (char_length(category)<=140),
  region text not null default '' check (char_length(region)<=140),
  last_checked_on date,
  notes text not null default '' check (char_length(notes)<=6000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index career_events_owner_dates on public.career_events(user_id,archived_at,starts_on,id);
create index career_events_owner_status on public.career_events(user_id,archived_at,participation);
create index career_event_history_owner on public.career_event_history(user_id,event_id,created_at desc);
create index career_event_members_owner on public.career_event_members(user_id,event_id,archived_at);
create index career_event_sources_owner on public.career_event_sources(user_id,archived_at,name);

do $$
declare t text;
begin
  foreach t in array array['career_events','career_event_history','career_event_members','career_event_tasks','career_event_sources'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select on public.%I to authenticated',t);
    execute format('create policy event_owner on public.%I for all to authenticated using (user_id=(select auth.uid()) and (select auth.jwt()->''app_metadata''->''helpnote_owner'')=''true''::jsonb) with check (user_id=(select auth.uid()) and (select auth.jwt()->''app_metadata''->''helpnote_owner'')=''true''::jsonb)',t);
    if t in ('career_events','career_event_members','career_event_sources') then
      execute format('grant insert, update on public.%I to authenticated',t);
      execute format('create trigger event_touch before update on public.%I for each row execute function public.helpnote_touch_updated_at()',t);
    elsif t='career_event_tasks' then
      execute format('grant insert on public.%I to authenticated',t);
    end if;
  end loop;
end $$;

create function public.record_career_event_history() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    insert into public.career_event_history(user_id,event_id,from_status,to_status)
      values(new.user_id,new.id,null,new.participation);
  elsif old.participation is distinct from new.participation then
    insert into public.career_event_history(user_id,event_id,from_status,to_status)
      values(new.user_id,new.id,old.participation,new.participation);
  end if;
  return new;
end $$;
revoke all on function public.record_career_event_history() from public, anon, authenticated;
create trigger career_event_history after insert or update on public.career_events
for each row execute function public.record_career_event_history();

-- The owner's explicit action creates a canonical task once. Subsequent syncs only
-- refresh the due date of an open task; completed tasks and manual edits are preserved.
create function public.sync_career_event_task(p_event uuid,p_purpose text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare
  e public.career_events%rowtype;
  task uuid;
  deadline date;
  task_title text;
begin
  if p_purpose not in ('registration','attendance','submission') then raise exception 'Unknown purpose'; end if;
  select * into e from public.career_events where id=p_event and user_id=(select auth.uid()) and archived_at is null for update;
  if not found then raise exception 'Event is unavailable'; end if;
  deadline=case p_purpose when 'registration' then e.registration_deadline when 'attendance' then e.starts_on else e.submission_deadline end;
  if deadline is null then raise exception 'Set the event date first'; end if;
  select task_id into task from public.career_event_tasks where user_id=e.user_id and event_id=e.id and purpose=p_purpose;
  if task is not null then
    update public.tasks set due_date=deadline where id=task and user_id=e.user_id and status='open' and due_date is distinct from deadline;
    return task;
  end if;
  task_title=left((case p_purpose when 'registration' then 'Register: ' when 'attendance' then 'Attend: ' else 'Submit: ' end)||e.title,180);
  insert into public.tasks(user_id,title,description,due_date,priority,status,project_id)
    values(e.user_id,task_title,'Created explicitly from Tech Events in HelpNote.',deadline,'Normal','open',e.project_id)
    returning id into task;
  insert into public.career_event_tasks(user_id,event_id,task_id,purpose) values(e.user_id,e.id,task,p_purpose);
  insert into public.calendar_task_reminders(user_id,task_id,enabled) values(e.user_id,task,true)
    on conflict(user_id,task_id) do nothing;
  return task;
end $$;
revoke all on function public.sync_career_event_task(uuid,text) from public, anon;
grant execute on function public.sync_career_event_task(uuid,text) to authenticated;

commit;
