begin;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"53626148-a782-423b-bc99-94834e315125","app_metadata":{"helpnote_owner":true}}', true);
do $$
declare p uuid := '20000000-0000-4000-8000-000000000001';
declare note uuid := '30000000-0000-4000-8000-000000000001';
declare task uuid := '40000000-0000-4000-8000-000000000001';
declare entry uuid;
declare stamp timestamptz;
begin
  insert into public.project_entries(project_id,kind,title,details,note_id,task_id)
    values(p,'requirement','Secure indexing','{"status":"approved","criteria":"Cataloguing is reproducible"}',note,task)
    returning id,updated_at into entry,stamp;
  if not exists(select from public.project_entries where id=entry and search_document @@ to_tsquery('simple','catalog:*')) then
    raise exception 'Structured entry search failed';
  end if;
  update public.project_entries set body='Revised requirement' where id=entry and updated_at=stamp;
  update public.project_entries set body='Stale requirement' where id=entry and updated_at=stamp;
  if found then raise exception 'Stale entry revision matched'; end if;
  begin
    insert into public.project_entries(project_id,kind,title,details,task_id)
      values('20000000-0000-4000-8000-000000000002','requirement','Foreign task','{"status":"approved"}',task);
    raise exception 'Cross-project requirement link accepted';
  exception when foreign_key_violation then null;
  end;
  begin
    insert into public.project_entries(project_id,kind,title) values(p,'research','Missing provenance');
    raise exception 'Research without an evidence status accepted';
  exception when check_violation then null;
  end;
  if not exists (select from public.notes where id=note and revision=0) then raise exception 'Entry changed canonical note'; end if;
end $$;
rollback;
