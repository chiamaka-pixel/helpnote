begin;

create unique index if not exists helpnote_invoice_ledger_owner_identity on public.finance_entries(user_id,id);
create unique index if not exists helpnote_invoice_document_engagement_identity on public.freelance_documents(user_id,engagement_id,id);

create function public.helpnote_invoice_total(p_items jsonb) returns bigint
language plpgsql immutable set search_path='' as $$
declare item jsonb; quantity numeric; unit_price numeric; total numeric:=0;
begin
 if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Invoice lines must be an array'; end if;
 if jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>20 then raise exception 'Enter 1 to 20 invoice lines'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  if jsonb_typeof(item)<>'object' or jsonb_typeof(item->'description') is distinct from 'string' or
     char_length(btrim(item->>'description')) not between 1 and 400 or
     jsonb_typeof(item->'quantity') is distinct from 'number' or jsonb_typeof(item->'unit_minor') is distinct from 'number' then
   raise exception 'Invalid invoice line';
  end if;
  quantity=(item->>'quantity')::numeric; unit_price=(item->>'unit_minor')::numeric;
  if quantity<>trunc(quantity) or quantity not between 1 and 100000 or
     unit_price<>trunc(unit_price) or unit_price not between 0 and 999999999999 then raise exception 'Invalid quantity or price'; end if;
  total=total+quantity*unit_price;
  if total>999999999999 then raise exception 'Invoice exceeds the supported limit';end if;
 end loop;
 return total::bigint;
end $$;
revoke all on function public.helpnote_invoice_total(jsonb) from public,anon;
grant execute on function public.helpnote_invoice_total(jsonb) to authenticated;

create table public.finance_invoices (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 engagement_id uuid, source_document_id uuid,
 title text not null check(char_length(btrim(title)) between 1 and 180),
 issuer text not null check(char_length(btrim(issuer)) between 1 and 180),
 recipient text not null check(char_length(btrim(recipient)) between 1 and 180),
 issuer_details text not null default '' check(char_length(issuer_details)<=1500),
 recipient_details text not null default '' check(char_length(recipient_details)<=1500),
 currency text not null default 'NGN' check(currency in ('NGN','USD','EUR','GBP')),
 items jsonb not null,
 total_minor bigint generated always as (public.helpnote_invoice_total(items)) stored,
 state text not null default 'draft' check(state in ('draft','issued','void')),
 invoice_number text,
 issued_on date, due_on date,
 terms text not null default '' check(char_length(terms)<=4000),
 notes text not null default '' check(char_length(notes)<=4000),
 void_reason text not null default '' check(char_length(void_reason)<=1000),
 reminder_task_id uuid,
 archived_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(user_id,id), unique(user_id,invoice_number), unique(user_id,reminder_task_id),
 foreign key(user_id,engagement_id) references public.freelance_engagements(user_id,id) on delete restrict,
 foreign key(user_id,engagement_id,source_document_id) references public.freelance_documents(user_id,engagement_id,id) on delete restrict,
 foreign key(user_id,reminder_task_id) references public.tasks(user_id,id) on delete set null (reminder_task_id),
 check(source_document_id is null or engagement_id is not null),
 check((state='draft' and invoice_number is null and issued_on is null) or
       (state in ('issued','void') and invoice_number is not null and issued_on is not null and total_minor>0)),
 check(issued_on is null or due_on is null or due_on>=issued_on),
 check(state<>'void' or char_length(btrim(void_reason))>0)
);
create table public.finance_invoice_counters (
 user_id uuid primary key references auth.users(id) on delete cascade,
 last_number bigint not null check(last_number between 1 and 999999999)
);
-- Only links are stored here. Actual received amounts and dates live in the existing ledger.
create table public.finance_invoice_payments (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 invoice_id uuid not null,
 finance_entry_id uuid not null,
 linked_at timestamptz not null default now(),
 unlinked_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(user_id,id),
 foreign key(user_id,invoice_id) references public.finance_invoices(user_id,id) on delete restrict,
 foreign key(user_id,finance_entry_id) references public.finance_entries(user_id,id) on delete restrict
);
create unique index finance_invoice_active_receipt on public.finance_invoice_payments(user_id,finance_entry_id) where unlinked_at is null;
create index finance_invoice_payment_owner on public.finance_invoice_payments(user_id,invoice_id,unlinked_at);
create index finance_invoice_owner_state on public.finance_invoices(user_id,state,archived_at,due_on);

do $$
declare t text;
begin
 foreach t in array array['finance_invoices','finance_invoice_counters','finance_invoice_payments'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('create policy invoice_owner on public.%I for select to authenticated using (user_id=(select auth.uid()) and (select auth.jwt()->''app_metadata''->''helpnote_owner'')=''true''::jsonb)',t);
 end loop;
end $$;
grant insert (id,user_id,engagement_id,source_document_id,title,issuer,recipient,issuer_details,recipient_details,currency,items,due_on,terms,notes) on public.finance_invoices to authenticated;
grant update (engagement_id,source_document_id,title,issuer,recipient,issuer_details,recipient_details,currency,items,due_on,terms,notes,archived_at) on public.finance_invoices to authenticated;
create policy invoice_create on public.finance_invoices for insert to authenticated with check(user_id=(select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner')='true'::jsonb and state='draft');
create policy invoice_edit on public.finance_invoices for update to authenticated using(user_id=(select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner')='true'::jsonb) with check(user_id=(select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner')='true'::jsonb);
create trigger invoice_touch before update on public.finance_invoices for each row execute function public.helpnote_touch_updated_at();
create trigger invoice_payment_touch before update on public.finance_invoice_payments for each row execute function public.helpnote_touch_updated_at();

create function public.helpnote_invoice_protect() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='INSERT' then
  if new.state<>'draft' then raise exception 'Create a draft first';end if;
 elsif old.state<>'draft' or new.state<>'draft' then
  -- Compare editable fields explicitly; generated values are not read in this BEFORE trigger.
  if (old.user_id,old.id,old.engagement_id,old.source_document_id,old.title,old.issuer,old.recipient,old.issuer_details,old.recipient_details,old.currency,old.items,old.due_on,old.terms,old.notes,old.created_at) is distinct from
     (new.user_id,new.id,new.engagement_id,new.source_document_id,new.title,new.issuer,new.recipient,new.issuer_details,new.recipient_details,new.currency,new.items,new.due_on,new.terms,new.notes,new.created_at) then
   raise exception 'Issued invoice content is locked';
  end if;
  if new.state is distinct from old.state and not ((old.state='draft' and new.state='issued') or (old.state='issued' and new.state='void')) then raise exception 'Invalid invoice transition';end if;
 end if;
 if new.source_document_id is not null and not exists(select 1 from public.freelance_documents d where d.user_id=new.user_id and d.engagement_id=new.engagement_id and d.id=new.source_document_id and d.kind='quotation' and d.status<>'draft') then raise exception 'Select a quotation for this engagement';end if;
 return new;
end $$;
revoke all on function public.helpnote_invoice_protect() from public,anon;
create trigger invoice_content_protection before insert or update on public.finance_invoices for each row execute function public.helpnote_invoice_protect();

create function public.helpnote_invoice_ledger_guard() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.finance_invoice_payments p where p.user_id=old.user_id and p.finance_entry_id=old.id and p.unlinked_at is null) then
  if tg_op='DELETE' then raise exception 'Unlink this invoice receipt before deleting the ledger entry';end if;
  if (old.user_id,old.id,old.amount_minor,old.currency,old.scope,old.direction,old.entry_date,old.archived_at) is distinct from
     (new.user_id,new.id,new.amount_minor,new.currency,new.scope,new.direction,new.entry_date,new.archived_at) then
   raise exception 'Unlink this invoice receipt before changing amount, date, currency, direction or archive state';
  end if;
 end if;
 if tg_op='DELETE' then return old;else return new;end if;
end $$;
revoke all on function public.helpnote_invoice_ledger_guard() from public,anon,authenticated;
create trigger invoice_ledger_protection before update or delete on public.finance_entries for each row execute function public.helpnote_invoice_ledger_guard();

create function public.helpnote_invoice_owner() returns uuid
language plpgsql stable set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null or coalesce(auth.jwt()->'app_metadata'->'helpnote_owner','false'::jsonb)<>'true'::jsonb then raise exception 'Owner access required' using errcode='42501';end if;
 return u;
end $$;
revoke all on function public.helpnote_invoice_owner() from public,anon;
grant execute on function public.helpnote_invoice_owner() to authenticated;

create function public.helpnote_invoice_paid(p_user uuid,p_invoice uuid) returns bigint
language sql stable set search_path='' as $$
 select coalesce(sum(e.amount_minor),0)::bigint
 from public.finance_invoice_payments p join public.finance_entries e on e.user_id=p.user_id and e.id=p.finance_entry_id
 where p.user_id=p_user and p.invoice_id=p_invoice and p.unlinked_at is null
$$;
revoke all on function public.helpnote_invoice_paid(uuid,uuid) from public,anon;
grant execute on function public.helpnote_invoice_paid(uuid,uuid) to authenticated;

create function public.issue_finance_invoice(p_invoice uuid,p_version timestamptz,p_issued date) returns text
language plpgsql security definer set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner(); i public.finance_invoices%rowtype; n bigint; code text;
begin
 select * into i from public.finance_invoices where user_id=u and id=p_invoice for update;
 if not found then raise exception 'Invoice unavailable';end if;
 if i.state='issued' and i.issued_on=p_issued then return i.invoice_number;end if;
 if i.state<>'draft' or i.archived_at is not null or i.updated_at is distinct from p_version then raise exception 'Refresh the draft before issuing';end if;
 if i.total_minor<=0 or p_issued is null or (i.due_on is not null and i.due_on<p_issued) then raise exception 'Set a positive total and valid issue/due dates';end if;
 insert into public.finance_invoice_counters(user_id,last_number) values(u,1)
 on conflict(user_id) do update set last_number=finance_invoice_counters.last_number+1 returning last_number into n;
 code='HN-'||lpad(n::text,greatest(6,char_length(n::text)),'0');
 update public.finance_invoices set state='issued',invoice_number=code,issued_on=p_issued where user_id=u and id=i.id;
 return code;
end $$;

create function public.link_finance_invoice_payment(p_invoice uuid,p_entry uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner(); i public.finance_invoices%rowtype; e public.finance_entries%rowtype; a public.finance_invoice_payments%rowtype; result uuid;
begin
 select * into i from public.finance_invoices where user_id=u and id=p_invoice for update;
 if not found then raise exception 'Invoice unavailable';end if;
 select * into e from public.finance_entries where user_id=u and id=p_entry for update;
 if not found then raise exception 'Ledger entry unavailable';end if;
 select * into a from public.finance_invoice_payments where user_id=u and finance_entry_id=e.id and unlinked_at is null;
 if found then
  if a.invoice_id=i.id then return a.id;end if;
  raise exception 'Ledger entry already belongs to another invoice';
 end if;
 if i.state<>'issued' or i.archived_at is not null or e.scope<>'business' or e.direction<>'income' or e.archived_at is not null or e.currency::text<>i.currency or e.amount_minor<=0 then raise exception 'Use an active same-currency business income for an issued invoice';end if;
 if e.amount_minor>i.total_minor-public.helpnote_invoice_paid(u,i.id) then raise exception 'Payment exceeds this invoice balance';end if;
 insert into public.finance_invoice_payments(user_id,invoice_id,finance_entry_id) values(u,i.id,e.id) returning id into result;
 return result;
end $$;

create function public.record_finance_invoice_payment(p_invoice uuid,p_request uuid,p_amount bigint,p_received date,p_reference text) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner(); i public.finance_invoices%rowtype; e public.finance_entries%rowtype; a public.finance_invoice_payments%rowtype; result uuid;
begin
 select * into i from public.finance_invoices where user_id=u and id=p_invoice for update;
 if not found then raise exception 'Invoice unavailable';end if;
 if p_request is null or p_amount is null or p_amount<=0 or p_received is null or p_reference is null or char_length(p_reference)>300 then raise exception 'Provide a valid payment';end if;
 select * into e from public.finance_entries where id=p_request and user_id=u for update;
 if found then
  select * into a from public.finance_invoice_payments where user_id=u and finance_entry_id=e.id and unlinked_at is null;
  if found and a.invoice_id=i.id and e.amount_minor=p_amount and e.entry_date=p_received and e.memo=p_reference then return a.id;end if;
  raise exception 'Receipt request already used or corrected; refresh before recording again';
 end if;
 if i.state<>'issued' or i.archived_at is not null or p_amount>i.total_minor-public.helpnote_invoice_paid(u,i.id) then raise exception 'Payment exceeds this invoice balance or invoice unavailable';end if;
 insert into public.finance_entries(id,user_id,scope,direction,title,category,amount_minor,currency,entry_date,memo)
 select p_request,u,r.scope,r.direction,left(i.invoice_number||' · '||i.title,180),'Invoice payment',p_amount,r.currency,p_received,p_reference
 from jsonb_populate_record(null::public.finance_entries,jsonb_build_object('scope','business','direction','income','currency',i.currency)) r;
 result=public.link_finance_invoice_payment(i.id,p_request);
 return result;
end $$;

create function public.unlink_finance_invoice_payment(p_invoice uuid,p_payment uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner(); i public.finance_invoices%rowtype; a public.finance_invoice_payments%rowtype;
begin
 select * into i from public.finance_invoices where user_id=u and id=p_invoice for update;
 if not found then raise exception 'Invoice unavailable';end if;
 select * into a from public.finance_invoice_payments where user_id=u and invoice_id=i.id and id=p_payment for update;
 if not found then raise exception 'Receipt link unavailable';end if;
 if a.unlinked_at is null then update public.finance_invoice_payments set unlinked_at=now() where user_id=u and id=a.id;end if;
 return a.finance_entry_id;
end $$;

create function public.void_finance_invoice(p_invoice uuid,p_version timestamptz,p_reason text) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner(); i public.finance_invoices%rowtype;
begin
 select * into i from public.finance_invoices where user_id=u and id=p_invoice for update;
 if not found then raise exception 'Invoice unavailable';end if;
 if i.state='void' and i.void_reason=p_reason then return i.id;end if;
 if i.state<>'issued' or i.archived_at is not null or i.updated_at is distinct from p_version or char_length(btrim(coalesce(p_reason,''))) not between 1 and 1000 then raise exception 'Refresh and provide a void reason';end if;
 if exists(select 1 from public.finance_invoice_payments where user_id=u and invoice_id=i.id and unlinked_at is null) then raise exception 'Resolve linked receipts before voiding';end if;
 update public.finance_invoices set state='void',void_reason=p_reason where user_id=u and id=i.id;
 return i.id;
end $$;

create function public.sync_finance_invoice_reminder(p_invoice uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner(); i public.finance_invoices%rowtype; target uuid; related_project uuid;
begin
 select * into i from public.finance_invoices where user_id=u and id=p_invoice and archived_at is null for update;
 if not found then raise exception 'Invoice unavailable';end if;
 if i.state<>'issued' or i.due_on is null or i.total_minor<=public.helpnote_invoice_paid(u,i.id) then raise exception 'A dated outstanding invoice is required';end if;
 if i.reminder_task_id is not null then
  insert into public.calendar_task_reminders(user_id,task_id,enabled) values(u,i.reminder_task_id,true) on conflict(user_id,task_id) do nothing;
  return i.reminder_task_id;
 end if;
 select project_id into related_project from public.freelance_engagements where user_id=u and id=i.engagement_id;
 insert into public.tasks(user_id,title,description,due_date,priority,status,project_id) values(u,left('Follow up invoice '||i.invoice_number,180),'Check actual invoice payment in HelpNote.',i.due_on,'Normal','open',related_project) returning id into target;
 update public.finance_invoices set reminder_task_id=target where user_id=u and id=i.id;
 insert into public.calendar_task_reminders(user_id,task_id,enabled) values(u,target,true) on conflict(user_id,task_id) do nothing;
 return target;
end $$;

create function public.finance_invoice_snapshot(p_invoice uuid) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner(); i public.finance_invoices%rowtype; paid bigint; receipts jsonb;
begin
 select * into i from public.finance_invoices where user_id=u and id=p_invoice;
 if not found then raise exception 'Invoice unavailable';end if;
 paid=public.helpnote_invoice_paid(u,i.id);
 select coalesce(jsonb_agg(to_jsonb(x) order by x.entry_date desc,x.payment_id),'[]'::jsonb) into receipts from (
  select p.id as payment_id,e.id as ledger_id,e.title,e.amount_minor::text as amount_minor,e.currency,e.entry_date,e.memo
  from public.finance_invoice_payments p join public.finance_entries e on e.user_id=p.user_id and e.id=p.finance_entry_id
  where p.user_id=u and p.invoice_id=i.id and p.unlinked_at is null order by e.entry_date desc,p.id limit 200
 ) x;
 return jsonb_build_object('paid_minor',paid::text,'balance_minor',case when i.state='issued' then (i.total_minor-paid)::text else '0' end,'receipts',receipts,
   'receipt_count',(select count(*) from public.finance_invoice_payments where user_id=u and invoice_id=i.id and unlinked_at is null));
end $$;

create function public.finance_advanced_report(p_from date,p_through date,p_today date) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare u uuid:=public.helpnote_invoice_owner(); result jsonb;
begin
 if p_from is null or p_through is null or p_today is null or p_from>p_through or p_through-p_from>366 then raise exception 'Choose a valid report period of at most 367 days';end if;
 with cash as (
  select currency::text as currency,sum(case when direction='income' then amount_minor else 0 end) as income,sum(case when direction='expense' then amount_minor else 0 end) as expense
  from public.finance_entries where user_id=u and scope='business' and archived_at is null and entry_date between p_from and p_through group by currency
 ), iv as (
  select i.currency,i.total_minor,i.due_on,public.helpnote_invoice_paid(u,i.id) as paid
  from public.finance_invoices i where i.user_id=u and i.state='issued'
 ), totals as (
  select currency,sum(total_minor) as billed,sum(paid) as paid,sum(total_minor-paid) as outstanding,
    sum(case when due_on<p_today then total_minor-paid else 0 end) as overdue,
    count(*) filter(where total_minor>paid) as unpaid_count
  from iv group by currency
 ), combined as (
  select coalesce(c.currency,t.currency) as currency,coalesce(c.income,0)::text as income_minor,coalesce(c.expense,0)::text as expense_minor,
   (coalesce(c.income,0)-coalesce(c.expense,0))::text as net_minor,
   coalesce(t.billed,0)::text as billed_minor,coalesce(t.paid,0)::text as paid_minor,coalesce(t.outstanding,0)::text as outstanding_minor,
   coalesce(t.overdue,0)::text as overdue_minor,coalesce(t.unpaid_count,0) as unpaid_count
  from cash c full join totals t on t.currency=c.currency
 )
 select coalesce(jsonb_agg(to_jsonb(combined) order by currency),'[]'::jsonb) into result from combined;
 return result;
end $$;

revoke all on function public.issue_finance_invoice(uuid,timestamptz,date), public.link_finance_invoice_payment(uuid,uuid), public.record_finance_invoice_payment(uuid,uuid,bigint,date,text), public.unlink_finance_invoice_payment(uuid,uuid), public.void_finance_invoice(uuid,timestamptz,text), public.sync_finance_invoice_reminder(uuid), public.finance_invoice_snapshot(uuid), public.finance_advanced_report(date,date,date) from public,anon;
grant execute on function public.issue_finance_invoice(uuid,timestamptz,date), public.link_finance_invoice_payment(uuid,uuid), public.record_finance_invoice_payment(uuid,uuid,bigint,date,text), public.unlink_finance_invoice_payment(uuid,uuid), public.void_finance_invoice(uuid,timestamptz,text), public.sync_finance_invoice_reminder(uuid), public.finance_invoice_snapshot(uuid), public.finance_advanced_report(date,date,date) to authenticated;

commit;
