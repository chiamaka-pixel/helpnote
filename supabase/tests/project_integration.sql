begin;
do $$
declare snapshot fixture.projects_2a_snapshot%rowtype;
begin
  select * into strict snapshot from fixture.projects_2a_snapshot;
  if snapshot.projects is distinct from (select jsonb_agg(to_jsonb(p)-'inventory_key' order by id) from public.projects p)
    or snapshot.tasks is distinct from (select jsonb_agg(to_jsonb(t)-array['milestone_id','parent_task_id','depends_on_task_id',
      'board_status','position','blocker','completed_at'] order by id) from public.tasks t)
    or snapshot.notes is distinct from (select jsonb_agg(to_jsonb(n) order by id) from public.notes n)
    or snapshot.recordings is distinct from (select jsonb_agg(to_jsonb(r) order by id) from public.recordings r)
    or snapshot.transcripts is distinct from (select jsonb_agg(to_jsonb(t) order by id) from public.transcripts t) then
    raise exception 'Populated 2.0A data or relationships changed in the 2.0B upgrade';
  end if;
end $$;
insert into auth.users(id) values('53626148-a782-423b-bc99-94834e315126');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}',true);
do $$
declare p uuid := '20000000-0000-4000-8000-000000000001';
declare created uuid;
begin
  if not public.apply_project_template(p,'software') or public.apply_project_template(p,'software') then
    raise exception 'Template application is not idempotent';
  end if;
  if not exists (select from public.project_milestone_progress(p) where total=3 and completed=0)
    or exists (select from public.project_milestones where project_id=p and (target_date is not null or completed_on is not null)) then
    raise exception 'Template added completion data or dates';
  end if;
  if public.apply_project_inventory_row('P01','Community Archive',p) <> p then raise exception 'Match lost ID'; end if;
  if not exists (select from public.notes where project_id=p) or not exists (select from public.tasks where project_id=p) then
    raise exception 'Import detached notes or tasks';
  end if;
  created := public.apply_project_inventory_row('P02','Synthetic inventory item');
  if public.apply_project_inventory_row('P02','Synthetic inventory item') <> created then raise exception 'Import duplicated project'; end if;
  if not exists (select from public.projects where id=created and development_status is null and commercial_status is null) then
    raise exception 'Import invented status';
  end if;
  if (public.project_workspace_summary(p)->>'task_total')::integer <> 1 then raise exception 'Overview task aggregate incorrect'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"53626148-a782-423b-bc99-94834e315126","app_metadata":{"helpnote_owner":true}}',true);
do $$ begin
  if public.project_workspace_summary('20000000-0000-4000-8000-000000000001') is not null then raise exception 'Cross-owner summary'; end if;
  if exists (select from public.project_activity) then raise exception 'Cross-owner activity'; end if;
  begin
    perform public.apply_project_template('20000000-0000-4000-8000-000000000001','personal');
    raise exception 'Cross-owner template accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
set local role anon;
select set_config('request.jwt.claims','{}',true);
do $$ begin
  begin
    perform public.project_workspace_summary('20000000-0000-4000-8000-000000000001');
    raise exception 'Anonymous summary accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
