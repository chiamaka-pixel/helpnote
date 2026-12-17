begin;

do $$
begin
  if not exists (select 1 from public.notes where title = 'Archive brief' and note_kind = 'note' and journal_on is null) then
    raise exception 'Legacy note classification changed';
  end if;
end;
$$;

insert into auth.users (id) values
  ('abc70000-0000-4000-8000-000000000001'),
  ('abc70000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"abc70000-0000-4000-8000-000000000001","app_metadata":{"helpnote_owner":true}}', true);

insert into public.notes (id, title, note_kind, journal_on, plain_text)
  values ('abc71000-0000-4000-8000-000000000001', 'Reflection', 'journal', '2026-12-01', 'Today I started testing.');
insert into public.notes (id, title, note_kind, plain_text, document)
  values ('abc71000-0000-4000-8000-000000000002', 'Groceries', 'shopping_list', 'Bread',
    '{"type":"doc","content":[{"type":"taskList","content":[{"type":"taskItem","attrs":{"checked":false},"content":[{"type":"paragraph","content":[{"type":"text","text":"Bread"}]}]}]}]}');

do $$
begin
  begin
    insert into public.notes (title, note_kind) values ('Missing entry date', 'journal');
    raise exception 'Journal note without a date was accepted';
  exception when check_violation then
    null;
  end;
  begin
    insert into public.notes (title, note_kind, journal_on) values ('List with a journal date', 'shopping_list', '2026-12-01');
    raise exception 'Shopping list accepted a journal date';
  exception when check_violation then
    null;
  end;
  if not exists (select 1 from public.notes where note_kind = 'shopping_list'
    and id = 'abc71000-0000-4000-8000-000000000002'
    and document #>> '{content,0,type}' = 'taskList') then
    raise exception 'The shopping list did not save a canonical checklist';
  end if;
  update public.notes set plain_text = 'Today I finished testing.'
    where id = 'abc71000-0000-4000-8000-000000000001';
  if not exists (select 1 from public.notes where id = 'abc71000-0000-4000-8000-000000000001'
    and revision = 1 and journal_on = '2026-12-01') then
    raise exception 'The existing note save behavior did not preserve the journal date';
  end if;
end;
$$;

select set_config('request.jwt.claims',
  '{"sub":"abc70000-0000-4000-8000-000000000002","app_metadata":{"helpnote_owner":true}}', true);
do $$
begin
  if exists (select 1 from public.notes where note_kind in ('journal', 'shopping_list')) then
    raise exception 'Another owner could read private personal notes';
  end if;
  update public.notes set title = 'Unexpected modification' where id = 'abc71000-0000-4000-8000-000000000001';
  if found then
    raise exception 'Another owner could change the journal';
  end if;
end;
$$;

rollback;
