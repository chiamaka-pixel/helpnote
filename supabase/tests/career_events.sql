begin;
insert into auth.users(id) values ('ce250000-0000-4000-8000-000000000001'),('ce250000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"ce250000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}',true);
insert into public.career_events(id,title,event_type,registration_deadline,starts_on,submission_deadline,price_kind,ticket_cost) values
 ('ce250000-0000-4000-8000-000000000010','Fixture hackathon','hackathon','2027-01-10','2027-01-20','2027-01-21','free',0);
insert into public.professional_contacts(id,name) values ('ce250000-0000-4000-8000-000000000011','Fixture teammate');
insert into public.career_event_members(event_id,contact_id,team_role) values ('ce250000-0000-4000-8000-000000000010','ce250000-0000-4000-8000-000000000011','Developer');
insert into public.career_event_sources(name,url) values ('Fixture community','https://example.test/');
update public.career_events set participation='registered' where id='ce250000-0000-4000-8000-000000000010';
update public.career_events set notes='No extra participation history' where id='ce250000-0000-4000-8000-000000000010';
do $$
declare first_task uuid; second_task uuid;
begin
 if (select count(*) from public.career_event_history where event_id='ce250000-0000-4000-8000-000000000010')<>2 then raise exception 'Expected initial and one changed status'; end if;
 if (select organizer_status from public.career_events where id='ce250000-0000-4000-8000-000000000010')<>'unknown' then raise exception 'Personal status changed organizer status'; end if;
 first_task=public.sync_career_event_task('ce250000-0000-4000-8000-000000000010','registration');
 second_task=public.sync_career_event_task('ce250000-0000-4000-8000-000000000010','registration');
 if first_task is distinct from second_task then raise exception 'Retry created duplicate tasks'; end if;
 if not exists(select from public.calendar_task_reminders where task_id=first_task and enabled) then raise exception 'Missing canonical task reminder'; end if;
 update public.career_events set registration_deadline='2027-01-12' where id='ce250000-0000-4000-8000-000000000010';
 perform public.sync_career_event_task('ce250000-0000-4000-8000-000000000010','registration');
 if (select due_date from public.tasks where id=first_task)<>'2027-01-12'::date then raise exception 'Open task due date did not sync'; end if;
 update public.tasks set status='completed' where id=first_task;
 update public.career_events set registration_deadline='2027-01-14' where id='ce250000-0000-4000-8000-000000000010';
 perform public.sync_career_event_task('ce250000-0000-4000-8000-000000000010','registration');
 if not exists(select from public.tasks where id=first_task and status='completed' and due_date='2027-01-12') then raise exception 'Completed task changed'; end if;
 begin
  insert into public.career_events(title,price_kind,ticket_cost) values ('Bad price','free',5);
  raise exception 'Invalid price allowed';
 exception when check_violation then null;
 end;
 begin
  insert into public.career_events(title,verification) values ('Bad verification','owner_verified');
  raise exception 'Missing verification date allowed';
 exception when check_violation then null;
 end;
 begin
  update public.career_event_history set to_status='attended';
  raise exception 'History mutation allowed';
 exception when insufficient_privilege then null;
 end;
 update public.career_events set archived_at=now() where id='ce250000-0000-4000-8000-000000000010';
 if not exists(select from public.career_event_tasks where task_id=first_task) then raise exception 'Archive broke task link'; end if;
 update public.career_events set archived_at=null where id='ce250000-0000-4000-8000-000000000010';
end $$;
select set_config('request.jwt.claims','{"sub":"ce250000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}',true);
do $$ begin
 if exists(select from public.career_events) or exists(select from public.career_event_history) or exists(select from public.career_event_members) or exists(select from public.career_event_tasks) or exists(select from public.career_event_sources) then raise exception 'Cross-owner access allowed'; end if;
 begin
  perform public.sync_career_event_task('ce250000-0000-4000-8000-000000000010','attendance');
  raise exception 'Cross-owner task creation allowed';
 exception when raise_exception then if sqlerrm='Cross-owner task creation allowed' then raise; end if;
 end;
end $$;
select set_config('request.jwt.claims','{"sub":"ce250000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":false}}',true);
do $$ begin
 if exists(select from public.career_events) or exists(select from public.career_event_tasks) then raise exception 'Non-owner access allowed'; end if;
end $$;
set local role anon;
do $$ begin
 begin
  perform id from public.career_events;
  raise exception 'Anonymous event query succeeded';
 exception when insufficient_privilege then null;
 end;
end $$;
rollback;
