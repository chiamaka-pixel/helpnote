create table public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  scope text not null check (scope in ('personal','business')),
  direction text not null check (direction in ('expense','income')),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  category text not null default '' check (char_length(category) <= 100),
  amount_minor bigint not null check (amount_minor between 1 and 999999999999),
  currency text not null check (currency in ('NGN','USD','GBP','EUR','CAD','GHS','KES','ZAR','JPY')),
  entry_date date not null check (entry_date between date '0001-01-01' and date '9999-12-31'),
  memo text not null default '' check (char_length(memo) <= 4000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index finance_entries_owner_scope_date on public.finance_entries(user_id, scope, entry_date desc, id)
  where archived_at is null;
create index finance_entries_owner_archived on public.finance_entries(user_id, scope, archived_at desc, id)
  where archived_at is not null;
create trigger finance_entries_touch before update on public.finance_entries
  for each row execute function public.helpnote_touch_updated_at();

alter table public.finance_entries enable row level security;
revoke all on public.finance_entries from public, anon, authenticated;
grant select,insert,update on public.finance_entries to authenticated;
create policy finance_entries_owner on public.finance_entries for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt()->'app_metadata'->'helpnote_owner') = 'true'::jsonb);

create function public.finance_month_totals(p_scope text, p_from date, p_through date)
returns table(currency text, income_minor text, expense_minor text)
language sql stable security invoker set search_path = '' as $$
  select f.currency,
    coalesce(sum(f.amount_minor) filter(where f.direction='income'),0)::text,
    coalesce(sum(f.amount_minor) filter(where f.direction='expense'),0)::text
  from public.finance_entries f
  where f.user_id = (select auth.uid())
    and (select auth.jwt()->'app_metadata'->'helpnote_owner') = 'true'::jsonb
    and f.scope = p_scope and f.archived_at is null
    and p_through - p_from between 0 and 31
    and f.entry_date between p_from and p_through
  group by f.currency order by f.currency;
$$;
revoke execute on function public.finance_month_totals(text,date,date) from public,anon,authenticated;
grant execute on function public.finance_month_totals(text,date,date) to authenticated;
