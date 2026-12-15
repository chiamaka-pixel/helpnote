alter table public.project_entries
  drop constraint project_entries_kind,
  add constraint project_entries_kind check (kind in ('overview','research','requirement','engineering','decision','issue','journal')),
  add constraint project_decision_status check (kind <> 'decision' or coalesce(details->>'status','') in ('proposed','accepted','rejected','superseded')),
  add constraint project_issue_status check (kind <> 'issue' or coalesce(details->>'status','') in ('open','investigating','in_progress','resolved','closed')),
  add constraint project_entry_kind_identity unique (user_id, project_id, id, kind),
  add column requirement_id uuid,
  add column requirement_kind text generated always as ('requirement'::text) stored,
  add constraint project_entry_requirement_fk foreign key (user_id, project_id, requirement_id, requirement_kind)
    references public.project_entries(user_id, project_id, id, kind) on delete restrict,
  add constraint project_entry_requirement_scope check (requirement_id is null or kind = 'decision');
create index project_entry_requirement_lookup on public.project_entries (user_id, project_id, requirement_id) where requirement_id is not null;

create table public.project_activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid not null,
  event text not null check (event in ('project_created','project_status','project_archived','project_restored',
    'milestone_completed','task_completed','documentation_added','documentation_changed','issue_resolved')),
  created_at timestamptz not null default now(),
  foreign key (user_id, project_id) references public.projects(user_id,id) on delete cascade
);
create index project_activity_recent on public.project_activity (user_id, project_id, created_at desc, id);
alter table public.project_activity enable row level security;
revoke all on public.project_activity from public, anon, authenticated;
grant select on public.project_activity to authenticated;
create policy project_activity_owner on public.project_activity for select to authenticated using (
  user_id = (select auth.uid()) and (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb
);

create function public.helpnote_record_project_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare activity text;
declare project uuid;
begin
  if tg_table_name = 'projects' then
    project := new.id;
    if tg_op = 'INSERT' then activity := 'project_created';
    elsif old.archived_at is null and new.archived_at is not null then activity := 'project_archived';
    elsif old.archived_at is not null and new.archived_at is null then activity := 'project_restored';
    elsif (old.status, old.development_status, old.commercial_status) is distinct from
      (new.status, new.development_status, new.commercial_status) then activity := 'project_status';
    end if;
  else
    project := new.project_id;
    if tg_table_name = 'project_entries' then
      if new.kind = 'issue' and new.details->>'status' = 'resolved' and
        (tg_op = 'INSERT' or old.details->>'status' is distinct from 'resolved') then activity := 'issue_resolved';
      elsif tg_op = 'INSERT' then activity := 'documentation_added';
      elsif (old.title,old.body,old.details,old.archived_at,old.note_id,old.task_id,old.milestone_id,old.requirement_id)
        is distinct from (new.title,new.body,new.details,new.archived_at,new.note_id,new.task_id,new.milestone_id,new.requirement_id) then
        activity := 'documentation_changed';
      end if;
    elsif new.status = 'completed' and (tg_op = 'INSERT' or old.status is distinct from 'completed') then
      activity := case when tg_table_name = 'tasks' then 'task_completed' else 'milestone_completed' end;
    end if;
  end if;
  if activity is not null and project is not null then
    insert into public.project_activity(user_id, project_id, event) values(new.user_id, project, activity);
  end if;
  return new;
end $$;
revoke all on function public.helpnote_record_project_activity() from public, anon, authenticated;
create trigger project_activity_capture after insert or update on public.projects for each row execute function public.helpnote_record_project_activity();
create trigger milestone_activity_capture after insert or update on public.project_milestones for each row execute function public.helpnote_record_project_activity();
create trigger task_activity_capture after insert or update on public.tasks for each row execute function public.helpnote_record_project_activity();
create trigger entry_activity_capture after insert or update on public.project_entries for each row execute function public.helpnote_record_project_activity();
