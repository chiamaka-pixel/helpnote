begin;

create table public.career_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name)<=160),
  headline text not null default '' check (char_length(headline)<=200),
  email text not null default '' check (char_length(email)<=254),
  phone text not null default '' check (char_length(phone)<=80),
  location text not null default '' check (char_length(location)<=200),
  links text not null default '' check (char_length(links)<=2000),
  summary text not null default '' check (char_length(summary)<=6000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id), unique(user_id,id)
);

create table public.career_profile_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('experience','education','skills','projects','certifications','achievements')),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  organization text not null default '' check (char_length(organization)<=200),
  started_on date,
  ended_on date,
  description text not null default '' check (char_length(description)<=6000),
  evidence_url text not null default '' check (char_length(evidence_url)<=1000 and (evidence_url='' or evidence_url ~ '^https?://')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (started_on is null or ended_on is null or ended_on>=started_on),
  unique(user_id,id)
);

create table public.career_document_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('cv','cover_letter')),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  template text not null default 'classic' check (template in ('classic','modern')),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content)='object' and octet_length(content::text)<=200000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id)
);

create table public.career_document_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  draft_id uuid not null,
  draft_updated_at timestamptz not null,
  kind text not null check (kind in ('cv','cover_letter')),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  template text not null check (template in ('classic','modern')),
  content jsonb not null check (jsonb_typeof(content)='object' and octet_length(content::text)<=200000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,id),
  unique(user_id,draft_id,draft_updated_at),
  foreign key(user_id,draft_id) references public.career_document_drafts(user_id,id) on delete restrict
);

-- A submission only records the owner's explicit selection; it never changes application status.
create table public.career_document_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  application_id uuid not null,
  version_id uuid not null,
  submitted_on date not null,
  notes text not null default '' check (char_length(notes)<=2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,application_id,version_id,submitted_on),
  foreign key(user_id,application_id) references public.job_applications(user_id,id) on delete restrict,
  foreign key(user_id,version_id) references public.career_document_versions(user_id,id) on delete restrict
);

create index career_profile_items_owner on public.career_profile_items(user_id,archived_at,kind,created_at);
create index career_document_drafts_owner on public.career_document_drafts(user_id,archived_at,updated_at desc);
create index career_document_versions_owner on public.career_document_versions(user_id,draft_id,created_at desc);
create index career_document_submissions_owner on public.career_document_submissions(user_id,application_id,submitted_on desc);

do $$
declare t text;
begin
  foreach t in array array['career_profiles','career_profile_items','career_document_drafts','career_document_versions','career_document_submissions'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select, insert on public.%I to authenticated',t);
    execute format('create policy owner_access on public.%I for all to authenticated using (user_id=(select auth.uid()) and (select auth.jwt()->''app_metadata''->''helpnote_owner'')=''true''::jsonb) with check (user_id=(select auth.uid()) and (select auth.jwt()->''app_metadata''->''helpnote_owner'')=''true''::jsonb)',t);
    if t in ('career_profiles','career_profile_items','career_document_drafts') then
      execute format('grant update on public.%I to authenticated',t);
      execute format('create trigger career_touch before update on public.%I for each row execute function public.helpnote_touch_updated_at()',t);
    end if;
  end loop;
end $$;

-- Capture the actual stored draft, not client-supplied snapshot contents.
create function public.career_snapshot_before_insert() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare d public.career_document_drafts%rowtype;
begin
  select * into d from public.career_document_drafts
    where user_id=new.user_id and id=new.draft_id and updated_at=new.draft_updated_at
      and archived_at is null for share;
  if not found then raise exception 'Draft is unavailable or has changed'; end if;
  new.kind=d.kind; new.title=d.title; new.template=d.template; new.content=d.content;
  return new;
end $$;
revoke all on function public.career_snapshot_before_insert() from public, anon;
create trigger career_snapshot before insert on public.career_document_versions
for each row execute function public.career_snapshot_before_insert();

commit;
