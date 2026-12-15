begin;
insert into auth.users (id) values ('53626148-a782-423b-bc99-94834e315126');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}', true);
do $$
declare p uuid := '20000000-0000-4000-8000-000000000001';
declare m uuid;
begin
  if (select total from public.project_milestone_progress(p)) <> 0 then raise exception 'Expected unmeasured project'; end if;
  insert into public.project_milestones(project_id,title,target_date) values (p,'First milestone','2026-12-31') returning id into m;
  insert into public.project_milestones(project_id,title,status) values (p,'Cancelled milestone','cancelled'),(p,'Second milestone','blocked');
  update public.project_milestones set status='completed', completed_on='2026-12-15', position=20 where id=m;
  if not exists (select from public.project_milestone_progress(p) where total=2 and completed=1) then raise exception 'Wrong milestone progress'; end if;
  update public.project_milestones set status='in_progress', completed_on=null where id=m;
  if not exists (select from public.project_milestone_progress(p) where total=2 and completed=0) then raise exception 'Reopening did not update progress'; end if;
  update public.project_milestones set archived_at=now() where id=m;
  if (select total from public.project_milestone_progress(p)) <> 1 then raise exception 'Archived milestone counted'; end if;
  begin
    update public.project_milestones set status='completed' where id=m;
    raise exception 'Accepted unavailable completion date';
  exception when check_violation then null;
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315126","app_metadata":{"helpnote_owner":true}}', true);
do $$ begin
  if exists (select from public.project_milestones) then raise exception 'Cross-owner milestone read'; end if;
  begin
    insert into public.project_milestones(project_id,title) values ('20000000-0000-4000-8000-000000000001','Foreign project');
    raise exception 'Cross-owner milestone insert';
  exception when foreign_key_violation then null;
  end;
end $$;
rollback;
