begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}';
insert into public.finance_entries (scope,direction,title,amount_minor,currency,entry_date,archived_at) values
  ('personal','expense','Fixture one',1,'NGN','2026-12-01',null),
  ('personal','expense','Fixture two',2,'NGN','2026-12-31',null),
  ('personal','income','Fixture three',100,'NGN','2026-12-10',null),
  ('personal','expense','USD fixture',200,'USD','2026-12-10',null),
  ('personal','expense','Archived fixture',200,'NGN','2026-12-10',now()),
  ('personal','expense','Outside month',200,'NGN','2027-01-01',null),
  ('business','expense','Business only',200,'NGN','2026-12-01',null);
do $$
begin
  if not exists (select from public.finance_month_totals('personal','2026-12-01','2026-12-31')
    where currency='NGN' and expense_minor='3' and income_minor='100') then
    raise exception 'Ledger range, scope, archive or exact total failed.';
  end if;
  if not exists (select from public.finance_month_totals('personal','2026-12-01','2026-12-31')
    where currency='USD' and expense_minor='200' and income_minor='0') then
    raise exception 'Currency totals were combined.';
  end if;
end $$;
set local request.jwt.claims = '{"sub":"c2210000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}';
do $$
begin
  if exists (select from public.finance_entries)
    or exists (select from public.finance_month_totals('personal','2026-12-01','2026-12-31')) then
    raise exception 'Cross-owner finance read succeeded.';
  end if;
end $$;
rollback;
