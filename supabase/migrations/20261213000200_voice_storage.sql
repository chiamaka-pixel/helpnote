insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voice-recordings', 'voice-recordings', false, 26214400, array['audio/webm', 'audio/mp4', 'audio/ogg']);

-- These restrictions apply even if another policy allows broader Storage access.
create policy helpnote_audio_owner on storage.objects as restrictive for all to public
using (
  bucket_id <> 'voice-recordings'
  or (
    (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb
    and owner_id = (select auth.uid())::text
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
)
with check (
  bucket_id <> 'voice-recordings'
  or (
    (select auth.jwt() -> 'app_metadata' -> 'helpnote_owner') = 'true'::jsonb
    and owner_id = (select auth.uid())::text
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
);

create policy helpnote_audio_no_update on storage.objects as restrictive for update to public
using (bucket_id <> 'voice-recordings') with check (bucket_id <> 'voice-recordings');

create policy helpnote_audio_pending_upload on storage.objects as restrictive for insert to authenticated
with check (
  bucket_id <> 'voice-recordings'
  or exists (
    select 1 from public.recordings
    where user_id = (select auth.uid()) and storage_path = name and status = 'uploading'
    for share
  )
);

create policy helpnote_audio_select on storage.objects for select to authenticated
using (bucket_id = 'voice-recordings');

create policy helpnote_audio_insert on storage.objects for insert to authenticated
with check (bucket_id = 'voice-recordings');

create policy helpnote_audio_delete on storage.objects for delete to authenticated
using (bucket_id = 'voice-recordings');
