"use client";

import { useSearchParams } from "next/navigation";
import { AudioLines, Download, Mic, Pause, Play, Square, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { Alert, Badge } from "@/components/ui/feedback";
import { FieldDescription, FormLabel, Textarea } from "@/components/ui/fields";
import { Dialog, DialogClose } from "@/components/ui/overlays";
import { setQuery } from "@/components/workspace/client-utils";
import { useWorkspace } from "@/components/workspace/session";
import { PageIntro, WorkspaceEmpty } from "@/components/workspace/shared";
import { useRecorder, waveformLength } from "./use-recorder";

function durationLabel(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export function VoiceWorkspace() {
  const params = useSearchParams();
  const { recordings, addRecording, removeRecording, updateRecording } = useWorkspace();
  const selected = recordings.find((record) => record.id === params.get("id"));
  const recorder = useRecorder((blob, duration) => setQuery({ id: addRecording(blob, duration) }));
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
          <p className="ws-inline-hint">Stop the recorder before leaving this page to keep the clip in this session.</p>
        </section>

        <section className="ws-playback" aria-labelledby="playback-title">
          <div className="ws-pane-head"><h2 id="playback-title">Playback & transcript</h2></div>
          {selected ? (
            <div className="ws-playback-body">
              <div className="ws-pane-head"><h3>{selected.title}</h3>
                <Dialog trigger={<IconButton aria-label="Delete recording" title="Delete recording"><Trash2 aria-hidden="true" /></IconButton>} title="Delete this recording?" description="This removes the audio and its transcript from the current session."
                  footer={<><DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose><DialogClose asChild><Button variant="destructive" onClick={() => { removeRecording(selected.id); setQuery({ id: null }); }}>Delete recording</Button></DialogClose></>} />
              </div>
              <audio key={selected.id} aria-label="Recorded audio" src={selected.url} controls preload="metadata" />
              <a className="hn-button" data-variant="outline" href={selected.url} download={`helpnote-${selected.createdAt}.${selected.mimeType.includes("mp4") ? "m4a" : selected.mimeType.includes("ogg") ? "ogg" : "webm"}`}><Download aria-hidden="true" /> Download audio</a>
            </div>
          ) : <WorkspaceEmpty icon={AudioLines} title="No audio selected">Record audio or choose a clip from this session.</WorkspaceEmpty>}
          <div className="ws-transcript">
            <FormLabel htmlFor="transcript">Transcript</FormLabel>
            <Textarea id="transcript" rows={4} placeholder={selected ? "Write or paste a transcript…" : "Choose a recording to write a transcript…"} disabled={!selected} value={selected?.transcript ?? ""} onChange={(event) => selected && updateRecording(selected.id, event.target.value)} />
            <Button variant="outline" disabled aria-describedby="transcription-status">Transcribe audio</Button>
            <FieldDescription id="transcription-status">Automatic transcription requires the OpenAI backend. You can enter a transcript here.</FieldDescription>
          </div>
        </section>
      </div>
      <section className="ws-recordings" aria-labelledby="recordings-title">
        <div className="ws-section-heading"><h2 id="recordings-title">Session recordings</h2></div>
        {recordings.length ? <ul className="ws-rows ws-note-rows">{recordings.map((recording) => <li key={recording.id}><button type="button" aria-current={selected?.id === recording.id ? "true" : undefined} onClick={() => setQuery({ id: recording.id })}><AudioLines size={17} aria-hidden="true" /><span><strong>{recording.title}</strong><small>{durationLabel(recording.duration)}</small></span></button></li>)}</ul>
          : <WorkspaceEmpty icon={Mic} title="No recordings yet">Completed recordings appear here for playback or download.</WorkspaceEmpty>}
      </section>
      <p className="ws-footnote">Recordings stay in this tab until you reload or close it. Download an audio copy to keep it.</p>
    </div>
  );
}
