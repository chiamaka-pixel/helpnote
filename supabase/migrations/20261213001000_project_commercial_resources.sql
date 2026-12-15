alter table public.transcripts add constraint transcripts_owner_identity unique(user_id,id);
alter table public.project_entries
  drop constraint project_entries_kind,
  add constraint project_entries_kind check (kind in ('overview','research','requirement','engineering','decision','issue','journal',
    'commercial','repository','deployment','resource')),
  add column recording_id uuid,
  add column transcript_id uuid,
  add foreign key (user_id,recording_id) references public.recordings(user_id,id) on delete set null (recording_id),
  add foreign key (user_id,transcript_id) references public.transcripts(user_id,id) on delete set null (transcript_id),
  add check (num_nonnulls(recording_id,transcript_id) <= 1 and
    (kind = 'resource' or (recording_id is null and transcript_id is null))),
  add check (kind <> 'repository' or coalesce(details->>'url','') ~ '^https://github\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+$'),
  add check (kind <> 'commercial' or (
    (not details ? 'development_cost' or details->>'development_cost' ~ '^\d{1,10}(\.\d{1,2})?$') and
    (not details ? 'operating_cost' or details->>'operating_cost' ~ '^\d{1,10}(\.\d{1,2})?$') and
    (not (details ?| array['development_cost','operating_cost']) or coalesce(details->>'currency','') ~ '^[A-Z]{3}$')
  ));
create unique index project_repo_url_once on public.project_entries(user_id,project_id,lower(details->>'url')) where kind='repository';
create index project_entry_recording_lookup on public.project_entries(user_id,recording_id) where recording_id is not null;
create index project_entry_transcript_lookup on public.project_entries(user_id,transcript_id) where transcript_id is not null;
