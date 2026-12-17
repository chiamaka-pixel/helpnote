create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 140),
  category text not null default '' check (char_length(category) <= 100),
  city text not null default '' check (char_length(city) <= 100),
  email text not null default '' check (char_length(email) <= 254),
  phone text not null default '' check (char_length(phone) <= 60),
  website text not null default '' check (char_length(website) <= 500 and (website = '' or website ~ '^https?://')),
  notes text not null default '' check (char_length(notes) <= 8000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  normalized_name text generated always as (lower(btrim(name))) stored,
  normalized_email text generated always as (lower(btrim(email))) stored,
  detail text not null default '' check (char_length(detail) <= 140),
  search_document tsvector generated always as (to_tsvector('simple', name || ' ' || category || ' ' || city || ' ' || email)) stored,
  unique (user_id, id)
);

create index organizations_owner_name on public.organizations (user_id, normalized_name, id);
create index organizations_owner_email on public.organizations (user_id, normalized_email) where normalized_email <> '';
create index organizations_active on public.organizations (user_id, normalized_name, id) where archived_at is null;
create index organizations_search on public.organizations using gin (search_document);
create trigger organizations_touch before update on public.organizations
  for each row execute function public.helpnote_touch_updated_at();
alter table public.organizations enable row level security;
revoke all on public.organizations from public, anon, authenticated;
grant select, insert, update on public.organizations to authenticated;
create policy organizations_owner on public.organizations for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create table public.professional_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 140),
  category text not null default '' check (char_length(category) <= 100),
  city text not null default '' check (char_length(city) <= 100),
  email text not null default '' check (char_length(email) <= 254),
  phone text not null default '' check (char_length(phone) <= 60),
  website text not null default '' check (char_length(website) <= 500 and (website = '' or website ~ '^https?://')),
  notes text not null default '' check (char_length(notes) <= 8000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  normalized_name text generated always as (lower(btrim(name))) stored,
  normalized_email text generated always as (lower(btrim(email))) stored,
  detail text not null default '' check (char_length(detail) <= 140),
  search_document tsvector generated always as (to_tsvector('simple', name || ' ' || category || ' ' || city || ' ' || email)) stored,
  unique (user_id, id)
);

create index professional_contacts_owner_name on public.professional_contacts (user_id, normalized_name, id);
create index professional_contacts_owner_email on public.professional_contacts (user_id, normalized_email) where normalized_email <> '';
create index professional_contacts_active on public.professional_contacts (user_id, normalized_name, id) where archived_at is null;
create index professional_contacts_search on public.professional_contacts using gin (search_document);
create trigger professional_contacts_touch before update on public.professional_contacts
  for each row execute function public.helpnote_touch_updated_at();
alter table public.professional_contacts enable row level security;
revoke all on public.professional_contacts from public, anon, authenticated;
grant select, insert, update on public.professional_contacts to authenticated;
create policy professional_contacts_owner on public.professional_contacts for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create table public.contact_affiliations (
  user_id uuid not null default auth.uid(),
  contact_id uuid not null,
  organization_id uuid not null,
  primary key (user_id, contact_id, organization_id),
  foreign key (user_id, contact_id) references public.professional_contacts (user_id, id) on delete cascade,
  foreign key (user_id, organization_id) references public.organizations (user_id, id) on delete cascade
);
create index contact_affiliations_organization on public.contact_affiliations (user_id, organization_id, contact_id);
alter table public.contact_affiliations enable row level security;
revoke all on public.contact_affiliations from public, anon, authenticated;
grant select, insert, delete on public.contact_affiliations to authenticated;
create policy contact_affiliations_owner on public.contact_affiliations for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (
    user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb
    and exists (select 1 from public.professional_contacts where (user_id, id) = (contact_affiliations.user_id, contact_affiliations.contact_id) and archived_at is null)
    and exists (select 1 from public.organizations where (user_id, id) = (contact_affiliations.user_id, contact_affiliations.organization_id) and archived_at is null)
  );
