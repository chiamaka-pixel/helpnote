begin;

create table public.education_terms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  institution text not null check (char_length(btrim(institution)) between 1 and 180),
  academic_session text not null check (char_length(btrim(academic_session)) between 1 and 100),
  term_name text not null check (char_length(btrim(term_name)) between 1 and 100),
  level_name text not null default '' check (char_length(level_name)<=100),
  starts_on date, ends_on date,
  status text not null default 'planned' check (status in ('planned','active','completed')),
  notes text not null default '' check (char_length(notes)<=6000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id),
  check (starts_on is null or ends_on is null or ends_on>=starts_on)
);
create unique index education_term_identity on public.education_terms(user_id,lower(btrim(institution)),lower(btrim(academic_session)),lower(btrim(term_name)));

create table public.education_courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  term_id uuid not null,
  code text not null check (char_length(btrim(code)) between 1 and 30),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  description text not null default '' check (char_length(description)<=8000),
  lecturer text not null default '' check (char_length(lecturer)<=180),
  credits integer check (credits between 0 and 100),
  timetable text not null default '' check (char_length(timetable)<=2000),
  result text not null default '' check (char_length(result)<=500),
  resources text not null default '' check (char_length(resources)<=8000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key(user_id,term_id) references public.education_terms(user_id,id) on delete restrict
);
create unique index education_course_identity on public.education_courses(user_id,term_id,lower(btrim(code)));

create table public.education_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id uuid, project_id uuid, note_id uuid, task_id uuid,
  kind text not null default 'assignment' check (kind in ('assignment','exam','class','study','revision','quiz')),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  scheduled_on date, due_on date, starts_time time, ends_time time,
  time_zone text not null default 'Africa/Lagos' check (char_length(time_zone) between 1 and 100),
  status text not null default 'planned' check (status in ('planned','in_progress','completed','cancelled')),
  instructions text not null default '' check (char_length(instructions)<=10000),
  result text not null default '' check (char_length(result)<=4000),
  resources text not null default '' check (char_length(resources)<=8000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id), unique(user_id,task_id),
  foreign key(user_id,course_id) references public.education_courses(user_id,id) on delete set null (course_id),
  foreign key(user_id,project_id) references public.projects(user_id,id) on delete set null (project_id),
  foreign key(user_id,note_id) references public.notes(user_id,id) on delete set null (note_id),
  foreign key(user_id,task_id) references public.tasks(user_id,id) on delete set null (task_id),
  check (starts_time is null or scheduled_on is not null),
  check (ends_time is null or scheduled_on is not null),
  check (starts_time is null or ends_time is null or ends_time>=starts_time)
);

create table public.education_placements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  application_id uuid, organization_id uuid, industry_supervisor_id uuid, university_supervisor_id uuid, project_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  institution text not null default '' check (char_length(institution)<=180),
  organization_name text not null default '' check (char_length(organization_name)<=180),
  role_name text not null default '' check (char_length(role_name)<=180),
  location text not null default '' check (char_length(location)<=240),
  status text not null default 'planned' check (status in ('planned','active','paused','completed','withdrawn')),
  starts_on date, ends_on date,
  objectives text not null default '' check (char_length(objectives)<=8000),
  duties text not null default '' check (char_length(duties)<=8000),
  university_requirements text not null default '' check (char_length(university_requirements)<=8000),
  letters_confirmation text not null default '' check (char_length(letters_confirmation)<=8000),
  report_notes text not null default '' check (char_length(report_notes)<=10000),
  certificate_details text not null default '' check (char_length(certificate_details)<=3000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id), unique(user_id,application_id),
  foreign key(user_id,application_id) references public.job_applications(user_id,id) on delete set null (application_id),
  foreign key(user_id,organization_id) references public.organizations(user_id,id) on delete set null (organization_id),
  foreign key(user_id,industry_supervisor_id) references public.professional_contacts(user_id,id) on delete set null (industry_supervisor_id),
  foreign key(user_id,university_supervisor_id) references public.professional_contacts(user_id,id) on delete set null (university_supervisor_id),
  foreign key(user_id,project_id) references public.projects(user_id,id) on delete set null (project_id),
  check (starts_on is null or ends_on is null or ends_on>=starts_on)
);

create table public.education_logbook (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  placement_id uuid not null, note_id uuid,
  kind text not null default 'daily' check (kind in ('daily','weekly','final')),
  entry_date date not null, period_end date,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  hours numeric(6,2) check (hours>=0 and hours<=1000),
  activities text not null default '' check (char_length(activities)<=12000),
  skills_learned text not null default '' check (char_length(skills_learned)<=6000),
  challenges text not null default '' check (char_length(challenges)<=6000),
  supervisor_feedback text not null default '' check (char_length(supervisor_feedback)<=6000),
  evidence text not null default '' check (char_length(evidence)<=8000),
  next_steps text not null default '' check (char_length(next_steps)<=6000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key(user_id,placement_id) references public.education_placements(user_id,id) on delete restrict,
  foreign key(user_id,note_id) references public.notes(user_id,id) on delete set null (note_id),
  check (period_end is null or period_end>=entry_date),
  check (kind<>'daily' or hours is null or hours<=24)
);

create table public.developer_learning (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  skill_id uuid, course_id uuid, project_id uuid, note_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  kind text not null default 'roadmap' check (kind in ('roadmap','study_session','exercise','challenge','quiz','resource','skill_review')),
  category text not null default '' check (char_length(category)<=140),
  level text not null default 'unassessed' check (level in ('unassessed','beginner','intermediate','advanced')),
  status text not null default 'planned' check (status in ('planned','in_progress','completed','paused')),
  starts_on date, target_on date, practiced_on date,
  minutes integer check (minutes between 0 and 1440),
  objectives text not null default '' check (char_length(objectives)<=8000),
  resources text not null default '' check (char_length(resources)<=8000),
  exercise text not null default '' check (char_length(exercise)<=12000),
  results text not null default '' check (char_length(results)<=10000),
  evidence_url text not null default '' check (char_length(evidence_url)<=1000 and (evidence_url='' or evidence_url ~ '^https?://')),
  review_notes text not null default '' check (char_length(review_notes)<=8000),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key(user_id,skill_id) references public.career_profile_items(user_id,id) on delete set null (skill_id),
  foreign key(user_id,course_id) references public.education_courses(user_id,id) on delete set null (course_id),
  foreign key(user_id,project_id) references public.projects(user_id,id) on delete set null (project_id),
  foreign key(user_id,note_id) references public.notes(user_id,id) on delete set null (note_id),
  check (starts_on is null or target_on is null or target_on>=starts_on)
);

create table public.developer_snippets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid, skill_id uuid, note_id uuid,
  kind text not null default 'snippet' check (kind in ('snippet','command','reference')),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  language text not null default '' check (char_length(language)<=100),
  code text not null default '' check (char_length(code)<=30000),
  explanation text not null default '' check (char_length(explanation)<=8000),
  tags text not null default '' check (char_length(tags)<=500),
  source_url text not null default '' check (char_length(source_url)<=1000 and (source_url='' or source_url ~ '^https?://')),
  archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(user_id,id),
  foreign key(user_id,project_id) references public.projects(user_id,id) on delete set null (project_id),
  foreign key(user_id,skill_id) references public.career_profile_items(user_id,id) on delete set null (skill_id),
  foreign key(user_id,note_id) references public.notes(user_id,id) on delete set null (note_id)
);

create index education_courses_term on public.education_courses(user_id,term_id,archived_at);
create index education_activity_dates on public.education_activities(user_id,archived_at,due_on,scheduled_on);
create index education_logbook_dates on public.education_logbook(user_id,placement_id,archived_at,entry_date);
create index developer_learning_owner on public.developer_learning(user_id,archived_at,kind,target_on);
create index developer_snippets_owner on public.developer_snippets(user_id,archived_at,title);

do $$
declare t text;
begin
  foreach t in array array['education_terms','education_courses','education_activities','education_placements','education_logbook','developer_learning','developer_snippets'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select, insert, update on public.%I to authenticated',t);
    execute format('create policy education_owner on public.%I for all to authenticated using (user_id=(select auth.uid()) and (select auth.jwt()->''app_metadata''->''helpnote_owner'')=''true''::jsonb) with check (user_id=(select auth.uid()) and (select auth.jwt()->''app_metadata''->''helpnote_owner'')=''true''::jsonb)',t);
    execute format('create trigger education_touch before update on public.%I for each row execute function public.helpnote_touch_updated_at()',t);
  end loop;
end $$;

-- Skill identities are reused from the professional profile, not silently created.
create function public.education_check_skill() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if tg_op='UPDATE' then
    if old.skill_id is not distinct from new.skill_id then return new; end if;
  end if;
  if new.skill_id is not null then
    if not exists (select 1 from public.career_profile_items where user_id=new.user_id and id=new.skill_id and kind='skills' and archived_at is null) then
      raise exception 'Select an active professional profile skill';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.education_check_skill() from public,anon;
create trigger developer_learning_skill before insert or update on public.developer_learning for each row execute function public.education_check_skill();
create trigger developer_snippet_skill before insert or update on public.developer_snippets for each row execute function public.education_check_skill();

create function public.sync_education_activity_task(p_activity uuid) returns uuid
language plpgsql security invoker set search_path='' as $$
declare
  a public.education_activities%rowtype;
  deadline date;
  target_task uuid;
begin
  select * into a from public.education_activities where id=p_activity and user_id=(select auth.uid()) and archived_at is null for update;
  if not found then raise exception 'Academic activity unavailable'; end if;
  deadline=coalesce(a.due_on,a.scheduled_on);
  if deadline is null then raise exception 'Set a due or scheduled date first'; end if;
  if a.task_id is not null then
    update public.tasks set due_date=deadline where id=a.task_id and user_id=a.user_id and status='open' and due_date is distinct from deadline;
    insert into public.calendar_task_reminders(user_id,task_id,enabled) values(a.user_id,a.task_id,true) on conflict(user_id,task_id) do nothing;
    return a.task_id;
  end if;
  insert into public.tasks(user_id,title,description,due_date,priority,status,project_id)
    values(a.user_id,left(a.title,180),'Created explicitly from Education in HelpNote.',deadline,'Normal','open',a.project_id) returning id into target_task;
  update public.education_activities set task_id=target_task where id=a.id and user_id=a.user_id;
  insert into public.calendar_task_reminders(user_id,task_id,enabled) values(a.user_id,target_task,true) on conflict(user_id,task_id) do nothing;
  return target_task;
end $$;
revoke all on function public.sync_education_activity_task(uuid) from public,anon;
grant execute on function public.sync_education_activity_task(uuid) to authenticated;

commit;
