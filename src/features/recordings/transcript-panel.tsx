"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { FieldDescription, FormLabel, Textarea } from "@/components/ui/fields";
import type { Recording } from "@/components/workspace/model";
import { useWorkspace } from "@/components/workspace/session";
import { detectedLanguageLabel, transcriptionEndpoint, type TranscriptionAvailability, type TranscriptionResponse } from "./transcription";

export function TranscriptPanel({ recording, managing }: { recording?: Recording; managing: boolean }) {
  const router = useRouter();
  const { updateRecording, transcribeRecording, applyTranscription, createNote, busy, saves } = useWorkspace();
  const [availability, setAvailability] = useState<TranscriptionAvailability>();
  const [statusError, setStatusError] = useState("");
  const [statusRetry, setStatusRetry] = useState(0);
  const [copy, setCopy] = useState<"copied" | "failed">();
  const id = recording?.id;
  const ready = recording?.status === "ready";
  const processing = ready && recording.transcriptionStatus === "processing";
  const hasTranscript = Boolean(recording?.transcript.trim());
  const failed = recording?.transcriptionStatus === "failed" || Boolean(recording?.transcriptionError);
  const saveStatus = id ? saves.statuses[id]?.status : undefined;

  useEffect(() => {
    if (!id || !ready || managing) return;
    const recordingId = id;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;

    async function refresh() {
      try {
        const response = await fetch(transcriptionEndpoint(recordingId), { cache: "no-store", signal: controller.signal });
        const result: TranscriptionResponse = await response.json();
        if (controller.signal.aborted) return;
        if (!result.transcription) throw new Error(result.message || "Could not check transcription status.");
        const { transcription } = result;
        setAvailability(transcription.availability);
        setStatusError("");
        applyTranscription(recordingId, transcription);
        if (transcription.status === "processing") timer = setTimeout(refresh, 2500);
      } catch (error) {
        if (!controller.signal.aborted) {
          setStatusError(error instanceof Error && error.name !== "SyntaxError" ? error.message : "Could not check transcription status.");
        }
      }
    }
    void refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [id, ready, managing, applyTranscription, statusRetry]);

  async function copyTranscript() {
    if (!recording) return;
    try {
      await navigator.clipboard.writeText(recording.transcript);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  function downloadTranscript() {
    if (!recording) return;
    const url = URL.createObjectURL(new Blob([recording.transcript], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `helpnote-transcript-${recording.createdAt}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function convertToNote() {
    if (!recording) return;
    const text = recording.transcript.replace(/\r\n?/g, "\n");
    const id = await createNote("", {
      title: Array.from(`Transcript · ${recording.title}`).slice(0, 180).join(""),
      text,
      document: {
        type: "doc",
        content: text.split("\n").map((line) => ({
          type: "paragraph", ...(line && { content: [{ type: "text", text: line }] }),
        })),
      },
    });
    if (id) router.push(`/notes?id=${id}`);
  }

  return (
    <div className="ws-transcript">
      <FormLabel htmlFor="transcript">Transcript</FormLabel>
      <Textarea id="transcript" rows={4} placeholder={recording ? "Write or paste a transcript…" : "Choose a recording to write a transcript…"}
        disabled={!ready || managing || processing} value={recording?.transcript ?? ""}
        onChange={(event) => { if (id) updateRecording(id, event.target.value); setCopy(undefined); }} />
      {ready && <>
        <div className="ws-inline-actions">
          <span className="ws-session-label" role="status">{processing ? "Transcribing audio…" : saveStatus === "saving" ? "Saving…"
            : saveStatus === "error" ? "Unsaved changes" : hasTranscript ? "Transcript saved"
              : failed ? "Transcription failed" : "Not transcribed"}</span>
          {hasTranscript && !processing && <Button variant="outline" disabled={managing} onClick={copyTranscript}>Copy transcript</Button>}
          {hasTranscript && !processing && <Button variant="outline" disabled={managing} onClick={downloadTranscript}>Download transcript</Button>}
          {hasTranscript && !processing && <Button variant="outline" loading={busy.includes("create-note")} disabled={managing} onClick={convertToNote}>Convert to note</Button>}
          {!hasTranscript && <Button variant="outline" loading={processing}
            disabled={!availability?.providerName || Boolean(statusError) || managing || saves.has(recording.id)} aria-describedby="transcription-info"
            onClick={() => transcribeRecording(recording.id)}>
            {processing ? "Transcribing…" : failed ? "Retry transcription" : "Transcribe audio"}
          </Button>}
        </div>
        {hasTranscript && recording.transcriptionLanguages.length > 0 &&
          <FieldDescription>Detected languages · {recording.transcriptionLanguages.map(detectedLanguageLabel).join(", ")}</FieldDescription>}
        {copy && <span role="status">{copy === "copied" ? "Transcript copied." : "Could not copy the transcript. You can download it instead."}</span>}
        {recording.transcriptionError && !hasTranscript && <Alert tone="error" announce="polite" title={recording.transcriptionError} />}
        {statusError && <Alert tone="error" announce="polite" title={statusError}>
          <Button variant="outline" onClick={() => setStatusRetry((value) => value + 1)}>Check transcription status</Button>
        </Alert>}
        {!hasTranscript && <FieldDescription id="transcription-info">{availability?.configurationMessage
          ? `${availability.configurationMessage} You can still write or paste a transcript.`
          : processing ? "Your transcript will appear here when it’s ready."
            : availability?.providerName ? `Transcribing sends this saved recording to ${availability.providerName}.` : "Checking transcription availability…"}</FieldDescription>}
      </>}
    </div>
  );
}
