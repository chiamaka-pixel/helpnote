begin;

do $$
declare relation text;
declare current_records jsonb;
declare old_records jsonb;
declare additional text[] := array['working_name','project_type','industry','development_status','commercial_status','priority','start_date','target_date','archived_at','search_document'];
begin
  for relation, old_records in select table_name, records from fixture.v1_snapshot loop
    execute format('select jsonb_agg((to_jsonb(t) - $1) order by id) from public.%I t', relation)
      into current_records using case when relation = 'projects' then additional else array[]::text[] end;
    if current_records is distinct from old_records then raise exception 'v1 records changed in %', relation; end if;
  end loop;
end $$;

insert into auth.users (id) values ('53626148-a782-423b-bc99-94834e315126');
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}', true);

do $$
declare existing uuid := '20000000-0000-4000-8000-000000000001';
declare created uuid := '20000000-0000-4000-8000-000000000003';
declare old_version timestamptz;
begin
  if not exists (select from public.projects where id = existing and status = 'On hold'
    and project_type is null and development_status is null and commercial_status is null and archived_at is null) then
    raise exception 'Legacy values were not preserved';
  end if;
  insert into public.projects (id, title, industry, working_name, project_type, development_status, commercial_status, priority, start_date, target_date)
  values (created, 'Reading Index', 'History', 'Shelf Atlas', 'software_product', 'testing', 'concept', 'High', '2026-12-01', '2026-12-31');
  if not exists (select from public.projects where id = created
    and search_document @@ to_tsquery('simple', 'hist:* & atlas:*')
    and project_type = 'software_product' and development_status = 'testing' and commercial_status = 'concept'
    and priority = 'High' and archived_at is null) then
    raise exception 'Project search or combined filters failed';
  end if;
  if not exists (select from public.search_workspace_projects('helf IST') where id = created) then
    raise exception 'Global project substring search failed';
  end if;
  select updated_at into strict old_version from public.projects where id = existing;
  update public.projects set development_status = 'deployed', status = 'Completed' where id = existing and updated_at = old_version;
  if not found then raise exception 'Owner project update failed'; end if;
  update public.projects set title = 'Stale edit' where id = existing and updated_at = old_version;
  if found then raise exception 'Stale edit overwrote the project'; end if;
  update public.projects set archived_at = now() where id = existing;
  if not exists (select from public.projects where id = existing and archived_at is not null and commercial_status is null) then
    raise exception 'Archive or independent commercial status failed';
  end if;
  if not exists (select from public.notes where project_id = existing) or not exists (select from public.tasks where project_id = existing) then
    raise exception 'Archive detached existing records';
  end if;
  update public.projects set archived_at = null where id = existing;
  if not exists (select from public.projects where id = existing and archived_at is null and development_status = 'deployed') then
    raise exception 'Restore changed the project lifecycle';
  end if;
  begin
    update public.projects set target_date = '2026-11-30' where id = created;
    raise exception 'Invalid date range accepted';
  exception when check_violation then null;
  end;
  begin
    update public.projects set commercial_status = 'deployed' where id = created;
    raise exception 'Invalid commercial stage accepted';
  exception when check_violation then null;
  end;
  begin
    update public.projects set project_type = 'unrecognized' where id = created;
    raise exception 'Invalid type accepted';
  exception when check_violation then null;
  end;
  if (select count(*) from (select id from public.projects order by updated_at desc, id offset 12 limit 12) page) <> 12 then
    raise exception 'Unexpected fixture pagination size';
  end if;
end $$;

select set_config('request.jwt.claims',
  '{"sub":"53626148-a782-423b-bc99-94834e315126","app_metadata":{"helpnote_owner":true}}', true);
do $$
begin
  if exists (select from public.projects where search_document @@ to_tsquery('simple','atlas:*')) then raise exception 'Cross-owner search succeeded'; end if;
  if exists (select from public.search_workspace_projects('atlas')) then raise exception 'Cross-owner global search succeeded'; end if;
  update public.projects set archived_at = now();
  if found then raise exception 'Cross-owner archive succeeded'; end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{}}', true);
do $$
begin
  if exists (select from public.projects) then raise exception 'Unprovisioned project read succeeded'; end if;
  begin
    insert into public.projects (title) values ('Unauthorized project');
    raise exception 'Unprovisioned project insert succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;

set local role anon;
select set_config('request.jwt.claims', '{}', true);
do $$
begin
  begin
    perform id from public.projects;
    raise exception 'Anonymous project read succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform id from public.search_workspace_projects('archive');
    raise exception 'Anonymous project search succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
