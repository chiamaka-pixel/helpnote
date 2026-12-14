alter table public.recordings
  add column transcription_status text not null default 'idle'
    check (transcription_status in ('idle', 'processing', 'completed', 'failed')),
  add column transcription_lease_until timestamptz,
  add column transcription_languages text[] not null default '{}',
  add constraint recordings_transcription_lease_check
    check ((transcription_status = 'processing') = (transcription_lease_until is not null));

-- An atomic claim survives browser reloads and works across application instances.
create function public.claim_recording_transcription(p_recording_id uuid)
returns timestamptz
language sql
security invoker
set search_path = ''
as $$
  update public.recordings as recording
  set transcription_status = 'processing',
      transcription_lease_until = pg_catalog.clock_timestamp() + interval '5 minutes'
  where recording.id = p_recording_id
    and recording.user_id = (select auth.uid())
    and recording.status = 'ready'
    and (recording.transcription_lease_until is null
      or recording.transcription_lease_until <= pg_catalog.clock_timestamp())
    and not exists (
      select from public.transcripts as transcript
      where transcript.user_id = recording.user_id and transcript.recording_id = recording.id
        and pg_catalog.btrim(transcript.content) <> ''
    )
  returning recording.transcription_lease_until;
$$;

-- Match the lease so a worker that timed out cannot finish a later attempt.
create function public.finish_recording_transcription(
  p_recording_id uuid, p_lease_until timestamptz, p_content text, p_languages text[]
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := (select auth.uid());
  wrote_transcript boolean;
begin
  perform 1 from public.recordings
  where id = p_recording_id and user_id = owner_id and status = 'ready'
    and transcription_lease_until = p_lease_until
    and transcription_lease_until > pg_catalog.clock_timestamp()
  for no key update;
  if not found then return false; end if;

  if p_content is null or pg_catalog.btrim(p_content) = '' then
    update public.recordings
    set transcription_status = 'failed', transcription_lease_until = null
    where id = p_recording_id and user_id = owner_id;
    return true;
  end if;

  insert into public.transcripts as existing (recording_id, user_id, content)
  values (p_recording_id, owner_id, p_content)
  on conflict (user_id, recording_id) do update
    set content = excluded.content
    where pg_catalog.btrim(existing.content) = '';
  wrote_transcript := found;

  update public.recordings
  set transcription_status = 'completed', transcription_lease_until = null,
      transcription_languages = case when wrote_transcript then coalesce(p_languages, '{}') else '{}' end
  where id = p_recording_id and user_id = owner_id;
  return true;
end;
$$;

revoke all on function public.claim_recording_transcription(uuid) from public, anon, authenticated;
revoke all on function public.finish_recording_transcription(uuid, timestamptz, text, text[]) from public, anon, authenticated;
grant execute on function public.claim_recording_transcription(uuid) to authenticated;
grant execute on function public.finish_recording_transcription(uuid, timestamptz, text, text[]) to authenticated;
