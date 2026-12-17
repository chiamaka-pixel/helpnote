begin;
insert into auth.users(id) values ('ce280000-0000-4000-8000-000000000001'),('ce280000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"ce280000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}',true);
insert into public.freelance_clients(id,title) values ('ce280000-0000-4000-8000-000000000010','Synthetic client');
insert into public.freelance_engagements(id,client_id,title) values ('ce280000-0000-4000-8000-000000000020','ce280000-0000-4000-8000-000000000010','Synthetic software project');
insert into public.freelance_documents(id,engagement_id,title,recipient,kind,amount_minor) values ('ce280000-0000-4000-8000-000000000030','ce280000-0000-4000-8000-000000000020','Quote','Client','quotation',30012);
update public.freelance_documents set status='sent',status_evidence='Synthetic communication' where id='ce280000-0000-4000-8000-000000000030';
insert into public.finance_invoices(id,engagement_id,source_document_id,title,issuer,recipient,items,due_on)
values('ce280000-0000-4000-8000-000000000040','ce280000-0000-4000-8000-000000000020','ce280000-0000-4000-8000-000000000030','Software invoice','Synthetic studio','Client','[{"description":"Build","quantity":3,"unit_minor":10001},{"description":"Support","quantity":1,"unit_minor":9}]','2027-02-01');
insert into public.finance_invoices(id,title,issuer,recipient,items,due_on)
values('ce280000-0000-4000-8000-000000000041','Second invoice','Studio','Client','[{"description":"Test","quantity":1,"unit_minor":10000}]','2027-02-01');
do $$
declare v timestamptz; n text; n2 text; a uuid; b uuid; c uuid; t uuid; snap jsonb; report jsonb; existing uuid:='ce280000-0000-4000-8000-000000000051';
begin
 if (select total_minor from public.finance_invoices where id='ce280000-0000-4000-8000-000000000040')<>30012 then raise exception 'Incorrect total';end if;
 if exists(select from public.finance_entries) then raise exception 'Draft created cash income';end if;
 begin
  perform public.helpnote_invoice_total('[{"description":"Invalid","quantity":1.5,"unit_minor":20}]');
  raise exception 'Invalid quantity accepted' using errcode='ZX001';
 exception when sqlstate 'P0001' then null;end;
 select updated_at into v from public.finance_invoices where id='ce280000-0000-4000-8000-000000000040';
 n=public.issue_finance_invoice('ce280000-0000-4000-8000-000000000040',v,date '2027-01-01');
 if n<>'HN-000001' or public.issue_finance_invoice('ce280000-0000-4000-8000-000000000040',v,date '2027-01-01')<>n then raise exception 'Issue not retry-safe';end if;
 select updated_at into v from public.finance_invoices where id='ce280000-0000-4000-8000-000000000041';
 n2=public.issue_finance_invoice('ce280000-0000-4000-8000-000000000041',v,date '2027-01-01');
 if n2<>'HN-000002' then raise exception 'Invoice number not unique';end if;
 if exists(select from public.finance_entries) then raise exception 'Issued invoice created cash income';end if;
 begin update public.finance_invoices set items='[{"description":"Changed","quantity":1,"unit_minor":1}]' where id='ce280000-0000-4000-8000-000000000040';raise exception 'Issued content mutable' using errcode='ZX001';exception when sqlstate 'P0001' then null;end;
 begin update public.finance_invoices set state='draft' where id='ce280000-0000-4000-8000-000000000040';raise exception 'Direct transition allowed';exception when insufficient_privilege then null;end;
 t=public.sync_finance_invoice_reminder('ce280000-0000-4000-8000-000000000040');
 if t is distinct from public.sync_finance_invoice_reminder('ce280000-0000-4000-8000-000000000040') then raise exception 'Duplicate reminder task';end if;
 a=public.record_finance_invoice_payment('ce280000-0000-4000-8000-000000000040','ce280000-0000-4000-8000-000000000050',10012,date '2027-01-10','First transfer');
 b=public.record_finance_invoice_payment('ce280000-0000-4000-8000-000000000040','ce280000-0000-4000-8000-000000000050',10012,date '2027-01-10','First transfer');
 if a is distinct from b or (select count(*) from public.finance_entries)<>1 then raise exception 'Retry duplicate booked';end if;
 snap=public.finance_invoice_snapshot('ce280000-0000-4000-8000-000000000040');
 if snap->>'paid_minor'<>'10012' or snap->>'balance_minor'<>'20000' then raise exception 'Partial payment balance incorrect';end if;
 begin perform public.record_finance_invoice_payment('ce280000-0000-4000-8000-000000000040','ce280000-0000-4000-8000-000000000052',20001,date '2027-01-11','Too much');raise exception 'Overpayment accepted' using errcode='ZX001';exception when sqlstate 'P0001' then null;end;
 if exists(select from public.finance_entries where id='ce280000-0000-4000-8000-000000000052') then raise exception 'Overpayment left orphan income';end if;
 insert into public.finance_entries(id,scope,direction,title,category,amount_minor,currency,entry_date,memo)
 values(existing,'business','income','Existing receipt','Invoice payment',20000,'NGN','2027-01-11','Already entered');
 c=public.link_finance_invoice_payment('ce280000-0000-4000-8000-000000000040',existing);
 if c is distinct from public.link_finance_invoice_payment('ce280000-0000-4000-8000-000000000040',existing) or (select count(*) from public.finance_entries)<>2 then raise exception 'Existing income duplicated';end if;
 begin perform public.link_finance_invoice_payment('ce280000-0000-4000-8000-000000000041',existing);raise exception 'Same ledger receipt allocated twice' using errcode='ZX001';exception when sqlstate 'P0001' then null;end;
 snap=public.finance_invoice_snapshot('ce280000-0000-4000-8000-000000000040');
 if snap->>'paid_minor'<>'30012' or snap->>'balance_minor'<>'0' then raise exception 'Paid balance incorrect';end if;
 begin update public.finance_entries set archived_at=now() where id=existing;raise exception 'Linked receipt archived' using errcode='ZX001';exception when sqlstate 'P0001' then null;end;
 select updated_at into v from public.finance_invoices where id='ce280000-0000-4000-8000-000000000040';
 begin perform public.void_finance_invoice('ce280000-0000-4000-8000-000000000040',v,'Unsafe void');raise exception 'Paid invoice voided' using errcode='ZX001';exception when sqlstate 'P0001' then null;end;
 insert into public.finance_entries(scope,direction,title,category,amount_minor,currency,entry_date,memo)
 values('business','expense','Synthetic expense','Expense',1000,'NGN','2027-01-12',''),('personal','income','Personal funds','Other',5000,'NGN','2027-01-12','');
 report=public.finance_advanced_report(date '2027-01-01',date '2027-01-31',date '2027-02-02');
 if report->0->>'income_minor'<>'30012' or report->0->>'expense_minor'<>'1000' or report->0->>'net_minor'<>'29012' or report->0->>'outstanding_minor'<>'10000' or report->0->>'overdue_minor'<>'10000' then raise exception 'Cash or invoice totals incorrect: %',report;end if;
 perform public.unlink_finance_invoice_payment('ce280000-0000-4000-8000-000000000040',c);
 if not exists(select from public.finance_entries where id=existing and amount_minor=20000) then raise exception 'Unlink deleted income';end if;
 snap=public.finance_invoice_snapshot('ce280000-0000-4000-8000-000000000040');
 if snap->>'paid_minor'<>'10012' or snap->>'balance_minor'<>'20000' then raise exception 'Unlink did not update balance';end if;
 perform public.unlink_finance_invoice_payment('ce280000-0000-4000-8000-000000000040',a);
 select updated_at into v from public.finance_invoices where id='ce280000-0000-4000-8000-000000000040';
 perform public.void_finance_invoice('ce280000-0000-4000-8000-000000000040',v,'Corrected invoice');
 if (select state from public.finance_invoices where id='ce280000-0000-4000-8000-000000000040')<>'void' then raise exception 'Void failed';end if;
 if (select count(*) from public.finance_entries)<>4 then raise exception 'Void changed cash records';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"ce280000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}',true);
do $$ begin
 if exists(select from public.finance_invoices) or exists(select from public.finance_invoice_payments) or exists(select from public.finance_invoice_counters) then raise exception 'Cross-owner read';end if;
 begin perform public.finance_invoice_snapshot('ce280000-0000-4000-8000-000000000040');raise exception 'Cross-owner snapshot accepted' using errcode='ZX001';exception when sqlstate 'P0001' then null;end;
 begin perform public.record_finance_invoice_payment('ce280000-0000-4000-8000-000000000041','ce280000-0000-4000-8000-000000000053',1,date '2027-01-15','Wrong owner');raise exception 'Cross-owner payment accepted' using errcode='ZX001';exception when sqlstate 'P0001' then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"ce280000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":false}}',true);
do $$ begin if exists(select from public.finance_invoices) then raise exception 'Non-owner read';end if;
 begin perform public.finance_advanced_report(date '2027-01-01',date '2027-01-31',date '2027-02-02');raise exception 'Non-owner report';exception when insufficient_privilege then null;end;
end $$;
set local role anon;
do $$ begin
 begin perform id from public.finance_invoices;raise exception 'Anonymous read';exception when insufficient_privilege then null;end;
 begin perform public.finance_invoice_snapshot('ce280000-0000-4000-8000-000000000040');raise exception 'Anonymous snapshot';exception when insufficient_privilege then null;end;
end $$;
rollback;
