import { connection } from "next/server";
import { selectTranscriptionProvider, transcribeAudio, transcriptionAvailability, TranscriptionError, transcriptionFailure, validateTranscriptionMetadata } from "@/features/recordings/transcription-server";
import { voiceBucket } from "@/features/recordings/audio";
import type { TranscriptionAvailability, TranscriptionResponse, TranscriptionSnapshot } from "@/features/recordings/transcription";
import { isSameOrigin } from "@/features/recordings/transcription-origin";
import { isWorkspaceOwner } from "@/lib/supabase/config";
import type { Row } from "@/lib/supabase/database";
import { serverSupabase } from "@/lib/supabase/server";

export const maxDuration = 180;

type Supabase = Awaited<ReturnType<typeof serverSupabase>>;
type Params = RouteContext<"/api/recordings/[id]/transcription">;

function json(body: TranscriptionResponse, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function readyRecording(client: Supabase, id: string, ownerId: string) {
  const { data: recording, error } = await client.from("recordings")
    .select("*").eq("id", id).eq("user_id", ownerId).eq("status", "ready").maybeSingle();
  if (error) throw error;
  if (!recording) throw new TranscriptionError(404, "Recording unavailable.");
  return recording;
}

async function ownedRecording(context: Params) {
  const client = await serverSupabase(true);
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError && (!authError.status || authError.status >= 500)) {
    throw new TranscriptionError(503, "Could not verify your HelpNote session. Try again.");
  }
  if (!user || !isWorkspaceOwner(user)) throw new TranscriptionError(401, "Sign in as the workspace owner to transcribe recordings.");

  const { id } = await context.params;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    throw new TranscriptionError(404, "Recording unavailable.");
  }
  return { client, recording: await readyRecording(client, id, user.id) };
}

async function readSnapshot(client: Supabase, recording: Row<"recordings">, availability: TranscriptionAvailability): Promise<TranscriptionSnapshot> {
  const { data, error } = await client.from("transcripts").select("content")
    .eq("user_id", recording.user_id).eq("recording_id", recording.id).maybeSingle();
  if (error) throw error;
  const content = data?.content ?? "";
  const active = recording.transcription_status === "processing" &&
    new Date(recording.transcription_lease_until ?? 0).getTime() > Date.now();
  const status = active ? "processing" : content.trim() ? "completed"
    : ["failed", "processing"].includes(recording.transcription_status) ? "failed" : "idle";
  return { status, content, languages: content.trim() ? recording.transcription_languages ?? [] : [], availability };
}

export async function GET(_request: Request, context: Params) {
  await connection();
  try {
    const { client, recording } = await ownedRecording(context);
    const availability = transcriptionAvailability(selectTranscriptionProvider());
    return json({ transcription: await readSnapshot(client, recording, availability) });
  } catch (error) {
    const failure = transcriptionFailure(error);
    return json({ message: failure.message }, failure.status);
  }
}

export async function POST(request: Request, context: Params) {
  if (!isSameOrigin(request)) return json({ message: "Open HelpNote directly to transcribe recordings." }, 403);

  try {
    const { client, recording } = await ownedRecording(context);
    const selection = selectTranscriptionProvider();
    if (!selection.provider) return json({ message: selection.configurationMessage }, 503);
    const { provider } = selection;
    const availability = transcriptionAvailability(selection);
    if (!recording.transcription_status) {
      return json({ message: "Apply the HelpNote transcription database migration to enable automatic transcription." }, 503);
    }
    const { id, mime_type, bytes, storage_path } = recording;
    const snapshot = await readSnapshot(client, recording, availability);
    if (snapshot.status === "completed" || snapshot.status === "processing") return json({ transcription: snapshot });
    validateTranscriptionMetadata(provider, bytes, mime_type);
    if (storage_path !== `${recording.user_id}/${id}`) throw new TranscriptionError(404, "Recording audio unavailable.");

    const { data: lease, error: claimError } = await client.rpc("claim_recording_transcription", { p_recording_id: id });
    if (claimError) throw claimError;
    if (!lease) {
      const current = await readyRecording(client, id, recording.user_id);
      return json({ transcription: await readSnapshot(client, current, availability) });
    }
    const finish = (content: string | null, languages: string[]) => client.rpc("finish_recording_transcription", {
      p_recording_id: id, p_lease_until: lease, p_content: content, p_languages: languages,
    });
    try {
      const audioResponse = await client.storage.from(voiceBucket).download(storage_path, {}, {
        cache: "no-store", signal: AbortSignal.timeout(20_000),
      });
      if (audioResponse.error || !audioResponse.data) {
        throw new TranscriptionError(502, "Could not read the saved audio. Check playback and try again.");
      }
      const { content, languages } = await transcribeAudio(provider, audioResponse.data, bytes, mime_type);
      const saved = await finish(content, languages);
      if (saved.error) throw new TranscriptionError(503, "The transcript could not be saved. Check the recording before retrying.");
      if (!saved.data) throw new TranscriptionError(409, "This transcription attempt expired or the recording changed.");
    } catch (error) {
      // The lease also expires if the process or database is unavailable.
      await Promise.resolve(finish(null, [])).catch(() => undefined);
      throw error;
    }
    const current = await readyRecording(client, id, recording.user_id);
    return json({ transcription: await readSnapshot(client, current, availability) });
  } catch (error) {
    const failure = transcriptionFailure(error);
    return json({ message: failure.message }, failure.status);
  }
}
