-- Run against a disposable local Supabase database after applying the migrations.
begin;

insert into auth.users (id) values
  ('a5fe2624-34f1-4974-bbaf-aa6a5ca06311'),
  ('a5fe2624-34f1-4974-bbaf-aa6a5ca06312');

insert into public.recordings (id, user_id, title, mime_type, bytes, duration_ms, status)
values
  ('a5fe2624-34f1-4974-bbaf-aa6a5ca06321', 'a5fe2624-34f1-4974-bbaf-aa6a5ca06311', 'Ready', 'audio/webm', 100, 1000, 'ready'),
  ('a5fe2624-34f1-4974-bbaf-aa6a5ca06322', 'a5fe2624-34f1-4974-bbaf-aa6a5ca06311', 'Pending', 'audio/webm', 100, 1000, 'uploading'),
  ('a5fe2624-34f1-4974-bbaf-aa6a5ca06323', 'a5fe2624-34f1-4974-bbaf-aa6a5ca06312', 'Other owner', 'audio/webm', 100, 1000, 'ready');

set local role anon;
do $$
begin
  begin
    perform public.claim_recording_transcription('a5fe2624-34f1-4974-bbaf-aa6a5ca06321');
    raise exception 'Anonymous claim was callable';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"a5fe2624-34f1-4974-bbaf-aa6a5ca06311","role":"authenticated"}', true);
do $$
begin
  if public.claim_recording_transcription('a5fe2624-34f1-4974-bbaf-aa6a5ca06321') is not null then
    raise exception 'An unprovisioned account claimed recording audio';
  end if;
end;
$$;

select set_config('request.jwt.claims',
  '{"sub":"a5fe2624-34f1-4974-bbaf-aa6a5ca06311","role":"authenticated","app_metadata":{"helpnote_owner":true}}', true);
do $$
declare
  recording_id uuid := 'a5fe2624-34f1-4974-bbaf-aa6a5ca06321';
  first_lease timestamptz;
  retry_lease timestamptz;
begin
  if public.claim_recording_transcription('a5fe2624-34f1-4974-bbaf-aa6a5ca06323') is not null
    or public.claim_recording_transcription('a5fe2624-34f1-4974-bbaf-aa6a5ca06322') is not null then
    raise exception 'Foreign or unsaved recording was claimed';
  end if;

  first_lease := public.claim_recording_transcription(recording_id);
  if first_lease is null or public.claim_recording_transcription(recording_id) is not null then
    raise exception 'Claim did not prevent a duplicate';
  end if;
  perform set_config('request.jwt.claims',
    '{"sub":"a5fe2624-34f1-4974-bbaf-aa6a5ca06312","role":"authenticated","app_metadata":{"helpnote_owner":true}}', true);
  if public.finish_recording_transcription(recording_id, first_lease, 'Foreign response', array['en']) then
    raise exception 'Another owner completed the attempt';
  end if;
  perform set_config('request.jwt.claims',
    '{"sub":"a5fe2624-34f1-4974-bbaf-aa6a5ca06311","role":"authenticated","app_metadata":{"helpnote_owner":true}}', true);
  if not public.finish_recording_transcription(recording_id, first_lease, null, '{}') then
    raise exception 'Could not mark a failed attempt';
  end if;
  if not exists (select from public.recordings where id = recording_id and transcription_status = 'failed') then
    raise exception 'Failure did not persist';
  end if;

  -- Use an expired processing lease to simulate an interrupted request.
  update public.recordings set transcription_status = 'processing', transcription_lease_until = now() - interval '1 minute'
  where id = recording_id;
  retry_lease := public.claim_recording_transcription(recording_id);
  if retry_lease is null or retry_lease = first_lease then raise exception 'Expired attempt could not be reclaimed'; end if;
  if public.finish_recording_transcription(recording_id, first_lease, 'Stale response', array['en']) then
    raise exception 'An older attempt overwrote its replacement';
  end if;
  if not public.finish_recording_transcription(recording_id, retry_lease, 'Fixture transcript', array['en', 'yo']) then
    raise exception 'Could not persist a completed attempt';
  end if;
  if not exists (select from public.transcripts where content = 'Fixture transcript')
    or not exists (select from public.recordings where id = recording_id and transcription_status = 'completed'
      and transcription_languages = array['en', 'yo']) then
    raise exception 'Transcript or detected languages did not persist';
  end if;
  if public.claim_recording_transcription(recording_id) is not null then raise exception 'Saved transcript was claimed again'; end if;

  update public.transcripts set content = '';
  retry_lease := public.claim_recording_transcription(recording_id);
  update public.transcripts set content = 'Owner edit during transcription';
  perform public.finish_recording_transcription(recording_id, retry_lease, 'Provider response', array['en']);
  if not exists (select from public.transcripts where content = 'Owner edit during transcription') then
    raise exception 'Transcription replaced a manual edit';
  end if;
end;
$$;

rollback;
