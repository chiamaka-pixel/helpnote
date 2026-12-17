begin;
insert into auth.users(id) values ('ce260000-0000-4000-8000-000000000001'),('ce260000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"ce260000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}',true);
insert into public.education_terms(id,institution,academic_session,term_name) values ('ce260000-0000-4000-8000-000000000010','Fixture institution','2026/2027','First semester');
insert into public.education_courses(id,term_id,code,title) values ('ce260000-0000-4000-8000-000000000011','ce260000-0000-4000-8000-000000000010','CSC101','Programming');
insert into public.education_activities(id,course_id,title,kind,due_on) values ('ce260000-0000-4000-8000-000000000012','ce260000-0000-4000-8000-000000000011','Fixture assignment','assignment','2027-02-01');
insert into public.education_placements(id,title) values ('ce260000-0000-4000-8000-000000000013','Fixture placement');
insert into public.education_logbook(placement_id,entry_date,title,hours,activities) values ('ce260000-0000-4000-8000-000000000013','2027-02-01','Day 1',7.25,'Fixture training');
insert into public.career_profile_items(id,kind,title) values ('ce260000-0000-4000-8000-000000000014','skills','Fixture SQL'),('ce260000-0000-4000-8000-000000000015','education','Not a skill');
insert into public.developer_learning(skill_id,course_id,title) values ('ce260000-0000-4000-8000-000000000014','ce260000-0000-4000-8000-000000000011','Practice SQL');
insert into public.developer_snippets(skill_id,title,code) values ('ce260000-0000-4000-8000-000000000014','SQL example',E'  select 1;\n');
do $$
declare a uuid; b uuid;
begin
 a=public.sync_education_activity_task('ce260000-0000-4000-8000-000000000012');
 b=public.sync_education_activity_task('ce260000-0000-4000-8000-000000000012');
 if a is distinct from b or not exists(select from public.calendar_task_reminders where task_id=a and enabled) then raise exception 'Canonical task/reminder idempotency failed'; end if;
 update public.education_activities set due_on='2027-02-02' where id='ce260000-0000-4000-8000-000000000012';
 perform public.sync_education_activity_task('ce260000-0000-4000-8000-000000000012');
 if (select due_date from public.tasks where id=a)<>'2027-02-02'::date then raise exception 'Task did not sync'; end if;
 update public.tasks set status='completed' where id=a;
 update public.education_activities set due_on='2027-02-03' where id='ce260000-0000-4000-8000-000000000012';
 perform public.sync_education_activity_task('ce260000-0000-4000-8000-000000000012');
 if not exists(select from public.tasks where id=a and status='completed' and due_date='2027-02-02') then raise exception 'Completed task changed'; end if;
 if (select code from public.developer_snippets where title='SQL example') is distinct from E'  select 1;\n' then raise exception 'Snippet changed'; end if;
 begin
  insert into public.education_courses(term_id,code,title) values ('ce260000-0000-4000-8000-000000000010','csc101','Duplicate');
  raise exception 'Duplicate course allowed';
 exception when unique_violation then null;end;
 begin
  insert into public.education_logbook(placement_id,entry_date,title,hours) values ('ce260000-0000-4000-8000-000000000013','2027-02-01','Invalid hours',25);
  raise exception 'Invalid daily hours allowed';
 exception when check_violation then null;end;
 begin
  insert into public.developer_learning(skill_id,title) values ('ce260000-0000-4000-8000-000000000015','Not a skill');
  raise exception 'Non-skill reference allowed';
 exception when raise_exception then if sqlerrm='Non-skill reference allowed' then raise;end if;end;
 update public.education_activities set archived_at=now() where id='ce260000-0000-4000-8000-000000000012';
 if not exists(select from public.tasks where id=a) then raise exception 'Archive removed canonical task';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"ce260000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}',true);
do $$ begin
 if exists(select from public.education_terms) or exists(select from public.education_courses) or exists(select from public.education_activities) or exists(select from public.education_placements) or exists(select from public.education_logbook) or exists(select from public.developer_learning) or exists(select from public.developer_snippets) then raise exception 'Cross-owner access';end if;
 begin
  insert into public.education_courses(term_id,code,title) values ('ce260000-0000-4000-8000-000000000010','CSC105','Cross-owner course');
  raise exception 'Cross-owner relation allowed';
 exception when foreign_key_violation then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"ce260000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":false}}',true);
do $$ begin if exists(select from public.education_terms) or exists(select from public.developer_snippets) then raise exception 'Non-owner access';end if;end $$;
set local role anon;
do $$ begin
 begin perform id from public.education_logbook;raise exception 'Anonymous access';exception when insufficient_privilege then null;end;
end $$;
rollback;
