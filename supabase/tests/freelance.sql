begin;
insert into auth.users(id) values ('ce270000-0000-4000-8000-000000000001'),('ce270000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"ce270000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}',true);
insert into public.freelance_clients(id,title) values ('ce270000-0000-4000-8000-000000000010','Synthetic client'),('ce270000-0000-4000-8000-000000000011','Second client');
insert into public.freelance_engagements(id,client_id,title,estimate_minor) values ('ce270000-0000-4000-8000-000000000020','ce270000-0000-4000-8000-000000000010','Website',25000001);
insert into public.freelance_documents(id,engagement_id,title,recipient,kind,amount_minor) values ('ce270000-0000-4000-8000-000000000030','ce270000-0000-4000-8000-000000000020','Quote','Synthetic client','quotation',25000001);
insert into public.freelance_activities(id,client_id,engagement_id,title,due_on) values ('ce270000-0000-4000-8000-000000000040','ce270000-0000-4000-8000-000000000010','ce270000-0000-4000-8000-000000000020','Follow-up','2027-02-01');
do $$
declare t uuid; again uuid;
begin
 if (select status from public.freelance_documents where id='ce270000-0000-4000-8000-000000000030')<>'draft' then raise exception 'Default document status incorrect';end if;
 begin
  insert into public.freelance_activities(client_id,engagement_id,title) values ('ce270000-0000-4000-8000-000000000011','ce270000-0000-4000-8000-000000000020','Wrong client');
  raise exception 'Cross-client relationship was accepted';
 exception when foreign_key_violation then null;end;
 update public.freelance_documents set status='sent',status_evidence='Email recorded',status_on='2027-01-10' where id='ce270000-0000-4000-8000-000000000030';
 begin
  update public.freelance_documents set amount_minor=1 where id='ce270000-0000-4000-8000-000000000030';
  raise exception 'Expected freeze' using errcode='ZX001';
 exception when sqlstate 'P0001' then null;end;
 begin
  update public.freelance_documents set status='draft' where id='ce270000-0000-4000-8000-000000000030';
  raise exception 'Expected transition rejection' using errcode='ZX001';
 exception when sqlstate 'P0001' then null;end;
 update public.freelance_documents set status='accepted',status_evidence='Client confirmed' where id='ce270000-0000-4000-8000-000000000030';
 if (select amount_minor from public.freelance_documents where id='ce270000-0000-4000-8000-000000000030')<>25000001 then raise exception 'Quote amount changed';end if;
 t=public.sync_freelance_activity_task('ce270000-0000-4000-8000-000000000040');
 again=public.sync_freelance_activity_task('ce270000-0000-4000-8000-000000000040');
 if t is distinct from again then raise exception 'Duplicate task';end if;
 update public.calendar_task_reminders set enabled=false where task_id=t;
 update public.freelance_activities set due_on='2027-02-03' where id='ce270000-0000-4000-8000-000000000040';
 perform public.sync_freelance_activity_task('ce270000-0000-4000-8000-000000000040');
 if (select due_date from public.tasks where id=t)<>'2027-02-03' or (select enabled from public.calendar_task_reminders where task_id=t) then raise exception 'Reminder preference or due date changed incorrectly';end if;
 update public.tasks set status='completed' where id=t;
 update public.freelance_activities set due_on='2027-02-04' where id='ce270000-0000-4000-8000-000000000040';
 perform public.sync_freelance_activity_task('ce270000-0000-4000-8000-000000000040');
 if (select due_date from public.tasks where id=t)<>'2027-02-03' then raise exception 'Completed task changed';end if;
 if exists(select from public.finance_entries) then raise exception 'Estimate improperly posted to finance';end if;
 update public.freelance_clients set archived_at=now() where id='ce270000-0000-4000-8000-000000000010';
 if not exists(select from public.freelance_engagements where id='ce270000-0000-4000-8000-000000000020') then raise exception 'Archive removed linked engagement';end if;
 update public.freelance_clients set archived_at=null where id='ce270000-0000-4000-8000-000000000010';
end $$;
select set_config('request.jwt.claims','{"sub":"ce270000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}',true);
do $$ begin
 if exists(select from public.freelance_clients) or exists(select from public.freelance_engagements) or exists(select from public.freelance_documents) or exists(select from public.freelance_activities) then raise exception 'Cross-owner read';end if;
 begin insert into public.freelance_engagements(client_id,title) values ('ce270000-0000-4000-8000-000000000010','Wrong owner');raise exception 'Cross-owner link';exception when foreign_key_violation then null;end;
 begin perform public.sync_freelance_activity_task('ce270000-0000-4000-8000-000000000040');raise exception 'Cross-owner sync accepted' using errcode='ZX001';exception when sqlstate 'P0001' then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"ce270000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":false}}',true);
do $$ begin if exists(select from public.freelance_clients) or exists(select from public.freelance_documents) then raise exception 'Unapproved owner access';end if;end $$;
set local role anon;
do $$ begin
 begin perform id from public.freelance_activities;raise exception 'Anonymous read';exception when insufficient_privilege then null;end;
 begin perform public.sync_freelance_activity_task('ce270000-0000-4000-8000-000000000040');raise exception 'Anonymous RPC';exception when insufficient_privilege then null;end;
end $$;
rollback;
