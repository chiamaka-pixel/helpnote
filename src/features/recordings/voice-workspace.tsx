"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AudioLines, Download, Mic, Pause, Play, Square, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Alert, Badge } from "@/components/ui/feedback";
import { FieldDescription, FormLabel, Textarea } from "@/components/ui/fields";
import { Dialog, DialogClose } from "@/components/ui/overlays";
import { setQuery } from "@/components/workspace/client-utils";
import { useWorkspace } from "@/components/workspace/session";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import { browserSupabase } from "@/lib/supabase/browser";
import { audioFilename, reportAudioFailure, voiceBucket } from "./audio";
import { useRecorder, waveformLength } from "./use-recorder";

function durationLabel(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function VoiceWorkspace() {
  const params = useSearchParams();
  const { recordings, addRecording, uploadRecording, removeRecording, updateRecording, previews, busy: operations, saves } = useWorkspace();
  const selected = recordings.find((record) => record.id === params.get("id"));
  const recorder = useRecorder((blob, duration) => {
    const id = addRecording(blob, duration);
    if (id) setQuery({ id });
  });
  const url = selected && previews[selected.id];
  const path = selected?.status === "ready" ? selected.path : undefined;
  const [source, setSource] = useState<{ path: string; url?: string }>();
  const [retry, setRetry] = useState(0);
  const [downloadError, setDownloadError] = useState<string>();
  const [downloading, setDownloading] = useState(false);
  const activeSource = source?.path === path ? source : undefined;
  const saveStatus = selected ? saves.statuses[selected.id]?.status : undefined;
  const managing = selected && operations.includes(selected.id);

  useEffect(() => {
    if (!path) return;
    let current = true;
    browserSupabase().storage.from(voiceBucket).createSignedUrl(path, 3600).then(({ data, error }) => {
      if (error) throw error;
      if (current) setSource({ path, url: data?.signedUrl });
    }).catch((error: unknown) => {
      reportAudioFailure("sign_playback", error);
      if (current) setSource({ path });
    });
    return () => { current = false; };
  }, [path, retry]);

  async function download() {
    if (!selected || downloading) return;
    setDownloading(true);
    setDownloadError(undefined);
    try {
      const filename = audioFilename(selected.createdAt, selected.mimeType);
      const link = document.createElement("a");
      if (url) link.href = url;
      else {
        const { data, error } = await browserSupabase().storage.from(voiceBucket)
          .createSignedUrl(selected.path, 60, { download: filename });
        if (error || !data) throw error ?? new Error("Download unavailable.");
        link.href = data.signedUrl;
      }
      link.download = filename;
      link.click();
    } catch (error) {
      reportAudioFailure("download", error);
      setDownloadError(selected.id);
    } finally {
      setDownloading(false);
    }
  }
  const inProgress = recorder.phase === "recording" || recorder.phase === "paused";
  const busy = recorder.phase === "requesting" || recorder.phase === "processing";
  const status = {
    idle: "Microphone off",
    requesting: "Waiting for microphone access",
    recording: "Recording",
    paused: "Paused",
    processing: "Preparing playback",
  }[recorder.phase];

  return (
    <div className="ws-page">
      <PageIntro title="Voice Notes" description="Capture what’s on your mind, then listen back or write it down." />
      <div className="ws-voice-grid">
        <section className="ws-recorder" aria-labelledby="recorder-title">
          <div className="ws-pane-head"><h2 id="recorder-title">Recorder</h2><Badge role="status" tone={recorder.phase === "recording" ? "recording" : "neutral"}>{status}</Badge></div>
          <div className="ws-recorder-center">
            <button className="ws-mic" type="button" disabled={busy} data-recording={inProgress || undefined} onClick={inProgress ? recorder.stop : recorder.start} aria-label={inProgress ? "Stop recording" : "Start recording"}>
              {inProgress ? <Square size={25} aria-hidden="true" /> : <Mic size={31} strokeWidth={1.6} aria-hidden="true" />}
            </button>
            <span className="ws-time" aria-label="Recording duration">{durationLabel(recorder.duration)}</span>
            <div className="ws-waveform" aria-hidden="true">
              {Array.from({ length: waveformLength }, (_, index) => {
                const gain = recorder.waveform[index - (waveformLength - recorder.waveform.length)] ?? 0;
                return <span key={index} style={{ height: `${2 + gain * 46}px` }} />;
              })}
            </div>
            {inProgress
              ? <Button variant="outline" onClick={recorder.pauseOrResume}>{recorder.phase === "paused" ? <><Play aria-hidden="true" /> Resume</> : <><Pause aria-hidden="true" /> Pause</>}</Button>
              : <Button onClick={recorder.start} loading={busy}><Mic aria-hidden="true" /> Record audio</Button>}
          </div>
          {recorder.error && <Alert tone="error" title={recorder.error} announce="assertive" />}
          <p className="ws-inline-hint">Stop the recorder to save the clip to your workspace.</p>
        </section>

        <section className="ws-playback" aria-labelledby="playback-title">
          <div className="ws-pane-head"><h2 id="playback-title">Playback & transcript</h2></div>
          {selected ? (
            <div className="ws-playback-body">
              <div className="ws-pane-head"><h3>{selected.title}</h3>
                <Dialog trigger={<IconButton aria-label="Delete recording" title="Delete recording" disabled={managing || saves.has(selected.id)}><Trash2 aria-hidden="true" /></IconButton>} title="Delete this recording?" description="This permanently removes the audio and its transcript."
                  footer={<><DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={async () => {
                    if (await removeRecording(selected) && new URLSearchParams(window.location.search).get("id") === selected.id) setQuery({ id: null });
                  }}>Delete recording</Button></DialogClose></>} />
              </div>
              {selected.status !== "deleting" && (url || activeSource?.url) &&
                <audio key={url || activeSource?.url} aria-label="Recorded audio" src={url || activeSource?.url} controls preload="metadata"
                  onError={() => { if (!url && path) setSource({ path }); }} />
              }
              {(url || path) && <Button variant="outline" loading={downloading} onClick={download}><Download aria-hidden="true" />{url ? "Download local audio" : "Download audio"}</Button>}
              {downloadError === selected.id && <Alert tone="error" announce="polite" title="Could not download the audio. Try again." />}
              {path && !activeSource && <p role="status">Loading audio…</p>}
              {path && activeSource && !activeSource.url && <Alert tone="error" title="Could not open the audio">
                <Button variant="outline" onClick={() => { setSource(undefined); setRetry((value) => value + 1); }}>Retry playback</Button>
              </Alert>}
              {selected.status === "uploading" && <div className="ws-inline-actions">
                {managing ? <span role="status">Saving audio…</span> : <>
                  {selected.uploadError && <Alert tone="error" title={selected.uploadError} announce="polite" />}
                  {!selected.localOnly && <Button variant="outline" onClick={() => uploadRecording(selected)}>{url ? "Retry upload" : "Check upload"}</Button>}
                </>}
              </div>}
              {selected.status === "deleting" && <p role="status">{managing ? "Deleting recording…" : "Deletion is incomplete. Use Delete recording to retry."}</p>}
            </div>
          ) : <WorkspaceEmpty icon={AudioLines} title="No audio selected">Record audio or choose a saved recording.</WorkspaceEmpty>}
          <div className="ws-transcript">
            <FormLabel htmlFor="transcript">Transcript</FormLabel>
            <Textarea id="transcript" rows={4} placeholder={selected ? "Write or paste a transcript…" : "Choose a recording to write a transcript…"} disabled={selected?.status !== "ready" || managing} value={selected?.transcript ?? ""} onChange={(event) => selected && updateRecording(selected.id, event.target.value)} />
            {selected?.status === "ready" && <span className="ws-session-label" role="status">{saveStatus === "saving" ? "Saving…" : saveStatus === "error" ? "Unsaved changes" : "Saved"}</span>}
            <Button variant="outline" disabled aria-describedby="transcription-status">Transcribe audio</Button>
            <FieldDescription id="transcription-status">Automatic transcription requires the OpenAI backend. You can enter a transcript here.</FieldDescription>
          </div>
        </section>
      </div>
      <section className="ws-recordings" aria-labelledby="recordings-title">
        <div className="ws-section-heading"><h2 id="recordings-title">Recordings</h2></div>
        {recordings.length ? <ul className="ws-rows ws-note-rows">{recordings.map((recording) => <li key={recording.id}><button type="button" aria-current={selected?.id === recording.id ? "true" : undefined} onClick={() => setQuery({ id: recording.id })}><AudioLines size={17} aria-hidden="true" /><span><strong>{recording.title}</strong><small>{durationLabel(recording.duration)}{recording.status === "uploading" ? recording.uploadError ? " · Unsaved" : " · Upload pending" : recording.status === "deleting" ? " · Deletion pending" : ""}</small></span></button></li>)}</ul>
          : <WorkspaceEmpty icon={Mic} title="No recordings yet">Completed recordings appear here for playback or download.</WorkspaceEmpty>}
      </section>
    </div>
  );
}
