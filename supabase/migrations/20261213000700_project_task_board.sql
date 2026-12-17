alter table public.tasks
  add column milestone_id uuid,
  add column parent_task_id uuid,
  add column depends_on_task_id uuid,
  add column board_status text check (board_status in ('backlog','todo','in_progress','blocked','in_review','done')),
  add column position integer not null default 0 check (position between 0 and 1000000),
  add column blocker text not null default '' check (char_length(blocker) <= 2000),
  add column completed_at timestamptz,
  add constraint tasks_project_identity unique (user_id, project_id, id),
  add constraint tasks_linked_to_project check (
    project_id is not null or (milestone_id is null and parent_task_id is null and depends_on_task_id is null)
  ),
  add constraint tasks_board_matches_completion check (
    board_status is null or ((board_status = 'done') = (status = 'completed'))
  ),
  add constraint tasks_milestone_fk foreign key (user_id, project_id, milestone_id)
    references public.project_milestones (user_id, project_id, id) on delete restrict,
  add constraint tasks_parent_fk foreign key (user_id, project_id, parent_task_id)
    references public.tasks (user_id, project_id, id) on delete set null (parent_task_id),
  add constraint tasks_depends_on_fk foreign key (user_id, project_id, depends_on_task_id)
    references public.tasks (user_id, project_id, id) on delete set null (depends_on_task_id);

create index tasks_board_positions on public.tasks (user_id, project_id, board_status, position, id);
create index tasks_milestone_lookup on public.tasks (user_id, project_id, milestone_id);
create index tasks_parent_lookup on public.tasks (user_id, project_id, parent_task_id) where parent_task_id is not null;
create index tasks_dependency_lookup on public.tasks (user_id, project_id, depends_on_task_id) where depends_on_task_id is not null;

create function public.helpnote_sync_task_board()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.project_id is distinct from old.project_id then
      if new.milestone_id is not distinct from old.milestone_id then new.milestone_id := null; end if;
      if new.parent_task_id is not distinct from old.parent_task_id then new.parent_task_id := null; end if;
      if new.depends_on_task_id is not distinct from old.depends_on_task_id then new.depends_on_task_id := null; end if;
    end if;
    if new.board_status is not distinct from old.board_status and new.status is distinct from old.status then
      new.board_status := case when new.status = 'completed' then 'done' else 'backlog' end;
    end if;
  end if;

  if new.board_status is not null then
    new.status := case when new.board_status = 'done' then 'completed' else 'open' end;
  end if;
  if new.status = 'open' then
    new.completed_at := null;
  elsif tg_op = 'INSERT' then
    new.completed_at := pg_catalog.clock_timestamp();
  elsif old.status <> 'completed' then
    new.completed_at := pg_catalog.clock_timestamp();
  else
    new.completed_at := old.completed_at;
  end if;

  if new.parent_task_id is not null or new.depends_on_task_id is not null then
    -- Serialize graph checks for edge writes to the same project.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.project_id::text, 1407));
    if exists (
      with recursive reachable(id) as (
        select e.id from (values (new.parent_task_id), (new.depends_on_task_id)) e(id) where e.id is not null
        union
        select e.id from reachable r join public.tasks t on t.id = r.id and t.user_id = new.user_id and t.project_id = new.project_id
        cross join lateral (values (t.parent_task_id), (t.depends_on_task_id)) e(id) where e.id is not null
      ) select from reachable where id = new.id
    ) then
      raise exception 'Task hierarchy or dependency contains a cycle' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

create trigger sync_task_board before insert or update on public.tasks
  for each row execute function public.helpnote_sync_task_board();
revoke all on function public.helpnote_sync_task_board() from public, anon, authenticated;
