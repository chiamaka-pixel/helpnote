alter table public.projects
  add column working_name text check (working_name is null or char_length(btrim(working_name)) between 1 and 120),
  add column project_type text check (project_type in (
    'software_product', 'freelance', 'personal', 'academic', 'learning', 'experiment', 'internal_business'
  )),
  add column industry text check (industry is null or char_length(btrim(industry)) between 1 and 120),
  add column development_status text check (development_status in (
    'idea', 'research', 'planning', 'design', 'in_development', 'testing', 'completed', 'deployed', 'maintenance', 'paused'
  )),
  add column commercial_status text check (commercial_status in (
    'not_for_sale', 'concept', 'market_validation', 'commercial_planning', 'preparing_for_launch',
    'ready_for_sale', 'launched', 'active_customers', 'discontinued'
  )),
  add column priority text check (priority in ('Low', 'Normal', 'High')),
  add column start_date date,
  add column target_date date,
  add column archived_at timestamptz,
  add constraint projects_dates_in_order check (target_date >= start_date),
  add column search_document tsvector generated always as (
    to_tsvector('pg_catalog.simple'::regconfig, title || ' ' || coalesce(working_name, '') || ' ' ||
      coalesce(industry, '') || ' ' || left(description, 16000))
  ) stored;

create index projects_owner_active_updated on public.projects (user_id, updated_at desc, id)
  where archived_at is null;
create index projects_owner_archived_updated on public.projects (user_id, updated_at desc, id)
  where archived_at is not null;
create index projects_search_document on public.projects using gin (search_document);

-- Global search retains the v1 substring behavior while bounding the result payload.
create function public.search_workspace_projects(p_query text)
returns table (id uuid, title text, working_name text, industry text, archived_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  with terms as (
    select term from pg_catalog.regexp_split_to_table(
      pg_catalog.lower(pg_catalog.btrim(pg_catalog.left(p_query, 160))), '\s+'
    ) as parts(term)
    where term <> ''
  )
  select p.id, p.title, p.working_name, p.industry, p.archived_at
  from public.projects p
  where p.user_id = (select auth.uid())
    and exists (select from terms)
    and not exists (
      select from terms
      where pg_catalog.strpos(
        pg_catalog.lower(p.title || ' ' || p.description || ' ' || coalesce(p.working_name, '') || ' ' || coalesce(p.industry, '')),
        terms.term
      ) = 0
    )
  order by p.updated_at desc, p.id
  limit 21
$$;

revoke execute on function public.search_workspace_projects(text) from public, anon, authenticated;
grant execute on function public.search_workspace_projects(text) to authenticated;
