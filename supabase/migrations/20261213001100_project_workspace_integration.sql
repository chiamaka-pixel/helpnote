create table public.project_template_applications (
  user_id uuid not null default auth.uid(),
  project_id uuid not null,
  template text not null check (template in ('software','freelance','full_stack','academic','personal','research')),
  created_at timestamptz not null default now(),
  primary key (user_id,project_id,template),
  foreign key (user_id,project_id) references public.projects(user_id,id) on delete cascade
);
alter table public.project_template_applications enable row level security;
revoke all on public.project_template_applications from public, anon, authenticated;
grant select, insert on public.project_template_applications to authenticated;
create policy project_template_applications_owner on public.project_template_applications for all to authenticated using (
  user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb
) with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create function public.apply_project_template(p_project uuid,p_template text)
returns boolean language plpgsql security invoker set search_path='' as $$
declare owner uuid := (select auth.uid());
declare titles text[];
declare last_position integer;
begin
  if not exists (select from public.projects where id=p_project and user_id=owner and archived_at is null) then
    raise exception 'Project unavailable' using errcode='42501';
  end if;
  titles := case p_template
    when 'software' then array['Define the problem and scope','Validate the first usable release','Review release readiness']
    when 'freelance' then array['Confirm client scope','Review delivery','Prepare handover']
    when 'full_stack' then array['Confirm core user flow','Review integration','Verify deployment readiness']
    when 'academic' then array['Review assignment brief','Prepare first draft','Check submission requirements']
    when 'personal' then array['Define outcome','Review progress','Review completion criteria']
    when 'research' then array['Frame research questions','Collect and review evidence','Summarize findings']
  end;
  if titles is null then raise exception 'Invalid template' using errcode='23514'; end if;
  insert into public.project_template_applications(user_id,project_id,template) values(owner,p_project,p_template)
    on conflict do nothing;
  if not found then return false; end if;
  select coalesce(max(position),0) into last_position from public.project_milestones where user_id=owner and project_id=p_project;
  insert into public.project_milestones(user_id,project_id,title,position)
    select owner,p_project,item.title,least(1000000,last_position+item.slot*10)::integer
    from pg_catalog.unnest(titles) with ordinality item(title,slot);
  return true;
end $$;
revoke all on function public.apply_project_template(uuid,text) from public, anon, authenticated;
grant execute on function public.apply_project_template(uuid,text) to authenticated;

alter table public.projects add column inventory_key text check (inventory_key ~ '^P(0[1-9]|1[0-9]|2[0-5])$');
create unique index projects_inventory_identity on public.projects(user_id,inventory_key) where inventory_key is not null;

-- For a separately approved import. Matching never rewrites titles, metadata or relations.
create function public.apply_project_inventory_row(p_key text,p_title text,p_match uuid default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare owner uuid := (select auth.uid());
declare existing uuid;
declare match_count bigint;
begin
  if owner is null or ((select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') is distinct from 'true'::jsonb) then
    raise exception 'Owner authorization required' using errcode='42501';
  end if;
  if p_key is null or p_key !~ '^P(0[1-9]|1[0-9]|2[0-5])$' or
    p_title is null or pg_catalog.char_length(pg_catalog.btrim(p_title)) not between 1 and 120 then
    raise exception 'Invalid inventory item' using errcode='23514';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(owner::text,1451));
  select id into existing from public.projects where user_id=owner and inventory_key=p_key;
  if existing is not null then
    if p_match is not null and p_match <> existing then raise exception 'Inventory key already claimed'; end if;
    return existing;
  end if;
  select count(*) into match_count from public.projects
    where user_id=owner and pg_catalog.lower(pg_catalog.btrim(title)) = pg_catalog.lower(pg_catalog.btrim(p_title));
  if p_match is not null then
    if match_count <> 1 then raise exception 'Existing project match is ambiguous or missing'; end if;
    update public.projects set inventory_key=p_key where user_id=owner and id=p_match and inventory_key is null and
      pg_catalog.lower(pg_catalog.btrim(title))=pg_catalog.lower(pg_catalog.btrim(p_title)) returning id into existing;
    if existing is null then raise exception 'Confirmed match changed'; end if;
    return existing;
  end if;
  if match_count > 0 then raise exception 'Existing project requires review'; end if;
  insert into public.projects(user_id,title,inventory_key) values(owner,pg_catalog.btrim(p_title),p_key) returning id into existing;
  return existing;
end $$;
revoke all on function public.apply_project_inventory_row(text,text,uuid) from public, anon, authenticated;
grant execute on function public.apply_project_inventory_row(text,text,uuid) to authenticated;

create function public.project_workspace_summary(p_project uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object(
    'task_total',(select count(*) from public.tasks t where t.user_id=p.user_id and t.project_id=p.id),
    'task_done',(select count(*) from public.tasks t where t.user_id=p.user_id and t.project_id=p.id and t.status='completed'),
    'open_issues',(select count(*) from public.project_entries e where e.user_id=p.user_id and e.project_id=p.id and e.kind='issue'
      and e.archived_at is null and e.details->>'status' not in ('resolved','closed')),
    'next_milestone',(select to_jsonb(m) from (select id,title,target_date from public.project_milestones
      where user_id=p.user_id and project_id=p.id and archived_at is null and status not in ('completed','cancelled')
      and target_date >= (now() at time zone 'Africa/Lagos')::date order by target_date,id limit 1) m),
    'milestones', coalesce((select jsonb_agg(m) from (select id,title,target_date,status from public.project_milestones
      where user_id=p.user_id and project_id=p.id and archived_at is null and target_date is not null and status not in ('completed','cancelled')
      order by target_date,id limit 5) m),'[]'::jsonb),
    'tasks_due', coalesce((select jsonb_agg(t) from (select id,title,due_date from public.tasks where user_id=p.user_id and project_id=p.id
      and status='open' and due_date is not null order by due_date,id limit 5) t),'[]'::jsonb),
    'blockers', coalesce((select jsonb_agg(t) from (select id,title from public.tasks where user_id=p.user_id and project_id=p.id
      and status='open' and (board_status='blocked' or blocker<>'') order by due_date nulls last,id limit 5) t),'[]'::jsonb),
    'documents', coalesce((select jsonb_agg(e) from (select id,title,kind from public.project_entries where user_id=p.user_id and project_id=p.id
      and archived_at is null and kind in ('overview','research','requirement','engineering','decision')
      order by updated_at desc,id limit 5) e),'[]'::jsonb),
    'repositories', coalesce((select jsonb_agg(e) from (select id,title,details->>'url' as url from public.project_entries
      where user_id=p.user_id and project_id=p.id and archived_at is null and kind='repository'
      order by updated_at desc,id limit 5) e),'[]'::jsonb)
  ) from public.projects p where p.id=p_project and p.user_id=(select auth.uid())
$$;
revoke all on function public.project_workspace_summary(uuid) from public, anon, authenticated;
grant execute on function public.project_workspace_summary(uuid) to authenticated;
