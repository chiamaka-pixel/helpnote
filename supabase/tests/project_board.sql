begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}', true);
do $$
declare p uuid := '20000000-0000-4000-8000-000000000001';
declare other_project uuid := '20000000-0000-4000-8000-000000000002';
declare a uuid;
declare b uuid;
declare m uuid;
declare other_m uuid;
begin
  insert into public.project_milestones(project_id,title) values (p,'Board target') returning id into m;
  insert into public.project_milestones(project_id,title) values (other_project,'Other target') returning id into other_m;
  insert into public.tasks(project_id,title,milestone_id,board_status,position) values (p,'Parent',m,'done',10) returning id into a;
  insert into public.tasks(project_id,title,parent_task_id,position) values (p,'Child',a,20) returning id into b;
  if not exists (select from public.tasks where id=a and status='completed' and completed_at is not null and position=10) then
    raise exception 'Board completion did not synchronize legacy status';
  end if;
  update public.tasks set status='open' where id=a;
  if not exists (select from public.tasks where id=a and board_status='backlog' and completed_at is null) then
    raise exception 'Legacy reopening did not synchronize board status';
  end if;
  begin
    update public.tasks set depends_on_task_id=b where id=a;
    raise exception 'Mixed parent and dependency cycle accepted';
  exception when check_violation then null;
  end;
  begin
    update public.tasks set milestone_id=other_m where id=a;
    raise exception 'Foreign-project milestone accepted';
  exception when foreign_key_violation then null;
  end;
  begin
    update public.tasks set project_id=other_project,parent_task_id=a where id=b;
    -- Legacy move detaches unchanged outgoing relationships.
    if exists (select from public.tasks where id=b and parent_task_id is not null) then raise exception 'Foreign parent retained'; end if;
  end;
  begin
    update public.tasks set parent_task_id=a where id=b;
    raise exception 'Foreign-project task accepted';
  exception when foreign_key_violation then null;
  end;
end $$;
rollback;
