-- Journal entries and lists are views over the same Notes records and policies.
alter table public.notes
  add column note_kind text not null default 'note'
    check (note_kind in ('note', 'journal', 'shopping_list')),
  add column journal_on date,
  add constraint notes_journal_day_matches_kind check ((note_kind = 'journal') = (journal_on is not null));

create index notes_owner_journal_day on public.notes (user_id, journal_on desc, id) where note_kind = 'journal';
create index notes_owner_shopping_list_recent on public.notes (user_id, updated_at desc, id) where note_kind = 'shopping_list';
