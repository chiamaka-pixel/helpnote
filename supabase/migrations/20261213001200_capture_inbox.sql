-- A capture can reference one canonical record. Deleting the destination leaves
-- the capture and the processing history intact for a safe retry.
alter table public.tasks add constraint tasks_owner_identity unique (user_id, id);

create table public.capture_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default '' check (char_length(title) <= 180),
  body text not null default '' check (char_length(body) <= 12000),
  source_url text check (
    char_length(source_url) <= 2048
    and source_url ~* '^https?://[^[:space:]/?#@]+([/?#][^[:cntrl:]]*)?$'
  ),
  note_id uuid,
  task_id uuid,
  processed_as text check (processed_as in ('note', 'task')),
  processed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint capture_has_content check (btrim(title) <> '' or btrim(body) <> '' or source_url is not null),
  constraint capture_processing_state check (
    (processed_as is null) = (processed_at is null)
    and (note_id is null or processed_as is not distinct from 'note')
    and (task_id is null or processed_as is not distinct from 'task')
    and num_nonnulls(note_id, task_id) <= 1
  ),
  foreign key (user_id, note_id) references public.notes(user_id, id) on delete set null (note_id),
  foreign key (user_id, task_id) references public.tasks(user_id, id) on delete set null (task_id)
);

create index capture_owner_inbox on public.capture_items (user_id, created_at desc, id) where archived_at is null;
create index capture_owner_archive on public.capture_items (user_id, archived_at desc, id) where archived_at is not null;
create index capture_note_lookup on public.capture_items (user_id, note_id) where note_id is not null;
create index capture_task_lookup on public.capture_items (user_id, task_id) where task_id is not null;

create trigger capture_items_touch before update on public.capture_items
  for each row execute function public.helpnote_touch_updated_at();

alter table public.capture_items enable row level security;
revoke all on public.capture_items from public, anon, authenticated;
grant select, insert, update on public.capture_items to authenticated;
create policy capture_items_owner on public.capture_items for all to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb)
  with check (user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb);

create function public.process_capture_item(p_capture uuid, p_kind text, p_existing uuid default null)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner uuid := auth.uid();
  draft public.capture_items%rowtype;
  destination uuid;
  destination_title text;
  destination_body text;
begin
  if owner is null or (auth.jwt() -> 'app_metadata' -> 'helpnote_owner') is distinct from 'true'::jsonb then
    raise exception 'Owner authorization required.' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('note', 'task') then
    raise exception 'Unsupported capture destination.' using errcode = '22023';
  end if;

  select * into draft from public.capture_items where id = p_capture and user_id = owner for update;
  if not found then
    raise exception 'Capture unavailable.' using errcode = 'P0002';
  end if;

  if draft.processed_as is not null then
    destination := coalesce(draft.note_id, draft.task_id);
    if draft.processed_as <> p_kind or (p_existing is not null and p_existing is distinct from destination) then
      raise exception 'Capture already processed to a different destination.' using errcode = '23514';
    end if;
    return destination;
  end if;
  if draft.archived_at is not null then
    raise exception 'Restore this capture before processing it.' using errcode = '23514';
  end if;

  destination_title := coalesce(nullif(btrim(draft.title), ''),
    nullif(left(btrim(split_part(ltrim(draft.body, E' \t\r\n'), E'\n', 1)), 180), ''),
    case when p_kind = 'note' then 'Captured note' else 'Captured task' end);
  destination_body := concat_ws(E'\n\n', nullif(draft.body, ''), draft.source_url);

  if p_existing is not null then
    if p_kind = 'note' then
      select id into destination from public.notes where id = p_existing and user_id = owner;
    else
      select id into destination from public.tasks where id = p_existing and user_id = owner;
    end if;
    if destination is null then
      raise exception 'Destination unavailable.' using errcode = 'P0002';
    end if;
  elsif p_kind = 'note' then
    insert into public.notes (user_id, title, plain_text, document)
    select owner, destination_title, destination_body, jsonb_build_object('type', 'doc', 'content',
      jsonb_agg(case when line = '' then jsonb_build_object('type', 'paragraph')
        else jsonb_build_object('type', 'paragraph', 'content',
          jsonb_build_array(jsonb_build_object('type', 'text', 'text', line))) end order by line_number))
      from regexp_split_to_table(destination_body, E'\r?\n') with ordinality as lines(line, line_number)
    returning id into destination;
  else
    insert into public.tasks (user_id, title, description)
      values (owner, destination_title, destination_body) returning id into destination;
  end if;

  update public.capture_items
  set note_id = case when p_kind = 'note' then destination end,
    task_id = case when p_kind = 'task' then destination end,
    processed_as = p_kind,
    processed_at = now()
  where id = draft.id and user_id = owner;
  return destination;
end;
$$;

revoke all on function public.process_capture_item(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.process_capture_item(uuid, text, uuid) to authenticated;
