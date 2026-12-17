begin;
insert into auth.users(id) values ('ce290000-0000-4000-8000-000000000001'),('ce290000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"ce290000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}',true);
insert into public.career_events(id,title,starts_on,registration_deadline)
values ('ce290000-0000-4000-8000-000000000010','Integration sample event','2027-02-02','2027-02-01');
insert into public.education_activities(id,title,scheduled_on,due_on)
values ('ce290000-0000-4000-8000-000000000020','Integration sample exam','2027-02-03','2027-02-03');
insert into public.freelance_clients(id,title,status)
values ('ce290000-0000-4000-8000-000000000030','Integration sample client','active');
insert into public.finance_invoices(id,title,issuer,recipient,items,due_on)
values ('ce290000-0000-4000-8000-000000000040','Integration sample invoice','Studio','Client','[{"description":"Test","quantity":1,"unit_minor":500}]','2027-02-05');
do $$
declare n bigint; v timestamptz; t uuid;
begin
 select count(*) into n from public.helpnote_integration_search('Integration sample','all');
 if n<>4 then raise exception 'Expected four matching records, got %',n; end if;
 if (select count(*) from public.helpnote_integration_search('Integration sample','business'))<>2 then raise exception 'Search scope failed';end if;
 if exists(select from public.helpnote_integration_search('%','all')) then raise exception 'Literal search treated percent as wildcard';end if;
 if exists(select from public.helpnote_integration_dates(date '2027-02-01',date '2027-02-07','Africa/Lagos') where record_kind='invoice') then raise exception 'Draft invoice projected as payable';end if;
 if (select count(*) from public.helpnote_integration_dates(date '2027-02-01',date '2027-02-07','Africa/Lagos'))<>3 then raise exception 'Source dates missing or duplicated';end if;
 t=public.sync_career_event_task('ce290000-0000-4000-8000-000000000010','registration');
 if exists(select from public.helpnote_integration_dates(date '2027-02-01',date '2027-02-07','Africa/Lagos') where label like 'Event registration%') then raise exception 'Linked task duplicated source date';end if;
 if (select count(*) from public.helpnote_integration_dates(date '2027-02-01',date '2027-02-07','Africa/Lagos'))<>2 then raise exception 'Unrelated date removed';end if;
 t=public.sync_education_activity_task('ce290000-0000-4000-8000-000000000020');
 select updated_at into v from public.finance_invoices where id='ce290000-0000-4000-8000-000000000040';
 perform public.issue_finance_invoice('ce290000-0000-4000-8000-000000000040',v,date '2027-02-01');
 if not exists(select from public.helpnote_integration_dates(date '2027-02-01',date '2027-02-07','Africa/Lagos') where record_kind='invoice') then raise exception 'Outstanding invoice missing';end if;
 if (select value from public.helpnote_integration_summary() where metric='invoices')<>1 then raise exception 'Unpaid invoice summary failed';end if;
 perform public.record_finance_invoice_payment('ce290000-0000-4000-8000-000000000040','ce290000-0000-4000-8000-000000000050',500,date '2027-02-03','Test receipt');
 if exists(select from public.helpnote_integration_dates(date '2027-02-01',date '2027-02-07','Africa/Lagos') where record_kind='invoice') then raise exception 'Paid invoice still projected';end if;
 if (select value from public.helpnote_integration_summary() where metric='invoices')<>0 then raise exception 'Paid invoice still counted';end if;
 if (select value from public.helpnote_integration_summary() where metric='clients')<>1 then raise exception 'Active client summary failed';end if;
 update public.career_events set archived_at=now() where id='ce290000-0000-4000-8000-000000000010';
 if exists(select from public.helpnote_integration_search('Integration sample event','events')) then raise exception 'Archived result leaked';end if;
 if exists(select from public.helpnote_integration_dates(date '2027-02-01',date '2027-02-07','Africa/Lagos') where record_kind='event') then raise exception 'Archived date leaked';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"ce290000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}',true);
do $$ begin
 if exists(select from public.helpnote_integration_search('Integration sample','all')) or exists(select from public.helpnote_integration_dates(date '2027-02-01',date '2027-02-07','Africa/Lagos')) then raise exception 'Cross-owner integration access';end if;
 if exists(select from public.helpnote_integration_summary() where value<>0) then raise exception 'Cross-owner summary access';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"ce290000-0000-4000-8000-000000000002","app_metadata":{}}',true);
do $$ begin
 begin perform public.helpnote_integration_search('sample','all');raise exception 'Non-owner search access' using errcode='ZX001';exception when insufficient_privilege then null;end;
 begin perform public.helpnote_integration_dates(date '2027-02-01',date '2027-02-07','Africa/Lagos');raise exception 'Non-owner dates access' using errcode='ZX001';exception when insufficient_privilege then null;end;
 begin perform public.helpnote_integration_summary();raise exception 'Non-owner summary access' using errcode='ZX001';exception when insufficient_privilege then null;end;
end $$;
set local role anon;
do $$ begin
 begin perform public.helpnote_integration_search('sample','all');raise exception 'Anonymous access' using errcode='ZX001';exception when insufficient_privilege then null;end;
end $$;
rollback;
