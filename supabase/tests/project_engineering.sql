begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}',true);
do $$
declare p uuid := '20000000-0000-4000-8000-000000000001';
declare requirement uuid;
declare issue uuid;
begin
  insert into public.project_entries(project_id,kind,title,details)
    values(p,'requirement','Requirement','{"status":"approved"}') returning id into requirement;
  insert into public.project_entries(project_id,kind,title,details,requirement_id)
    values(p,'decision','Accepted decision','{"status":"accepted"}',requirement);
  begin
    insert into public.project_entries(project_id,kind,title,details,requirement_id)
      values('20000000-0000-4000-8000-000000000002','decision','Foreign decision','{"status":"proposed"}',requirement);
    raise exception 'Decision linked to a foreign project requirement';
  exception when foreign_key_violation then null;
  end;
  insert into public.project_entries(project_id,kind,title,body,details)
    values(p,'issue','Issue','Private steps','{"status":"open"}') returning id into issue;
  update public.project_entries set details='{"status":"resolved","resolved_on":"2026-12-15"}' where id=issue;
  insert into public.project_entries(project_id,kind,title,details)
    values(p,'journal','Journal','{"recorded_on":"2026-12-15","work":"Validated"}');
  if not exists (select from public.project_activity where project_id=p and event='issue_resolved')
    or not exists (select from public.project_activity where project_id=p and event='documentation_added') then
    raise exception 'Expected events were missing';
  end if;
  if exists(select from public.project_activity a where to_jsonb(a)::text like '%Private steps%') then raise exception 'Activity contained document text'; end if;
  begin
    insert into public.project_activity(user_id,project_id,event) values(auth.uid(),p,'project_created');
    raise exception 'Direct activity insert accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
