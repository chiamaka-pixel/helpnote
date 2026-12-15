"use client";

import { useEffect, useRef, useState } from "react";
import { audioLimit } from "./audio";

type Phase = "idle" | "requesting" | "recording" | "paused" | "processing";
type Capture = {
  recorder: MediaRecorder;
  stream: MediaStream;
  meter?: AudioContext;
  interval?: number;
  accumulated: number;
  started: number;
};

export const waveformLength = 44;
const mimeTypes = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

function elapsed(capture: Capture) {
  return capture.accumulated + (capture.started ? performance.now() - capture.started : 0);
}

function release(capture: Capture) {
  window.clearInterval(capture.interval);
  capture.stream.getTracks().forEach((track) => track.stop());
  void capture.meter?.close().catch(() => undefined);
}

export function useRecorder(onComplete: (blob: Blob, duration: number) => void) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [duration, setDuration] = useState(0);
  const [waveform, setWaveform] = useState<number[]>([]);
  const [error, setError] = useState("");
  const current = useRef<Capture | null>(null);
  const request = useRef(0);

  useEffect(() => () => {
    request.current += 1;
    const capture = current.current;
    if (!capture) return;
    current.current = null;
    capture.recorder.onstop = null;
    capture.recorder.onerror = null;
    if (capture.recorder.state !== "inactive") capture.recorder.stop();
    release(capture);
  }, []);

  async function start() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Recording requires a supported browser on HTTPS or localhost.");
      return;
    }

    setPhase("requesting");
    setDuration(0);
    setWaveform([]);
    const token = ++request.current;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (token !== request.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const mimeType = mimeTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const capture: Capture = { recorder, stream, started: performance.now(), accumulated: 0 };
      const chunks: Blob[] = [];
      let bytes = 0;
      current.current = capture;

      recorder.ondataavailable = (event) => {
        if (!event.data.size) return;
        chunks.push(event.data);
        bytes += event.data.size;
        if (bytes >= audioLimit && current.current === capture && recorder.state !== "inactive") stop();
      };
      recorder.onerror = () => {
        if (current.current !== capture) return;
        current.current = null;
        release(capture);
        setPhase("idle");
        setError("The microphone recording stopped unexpectedly. Try recording again.");
      };
      recorder.onstop = () => {
        if (current.current !== capture) return;
        current.current = null;
        release(capture);
        const milliseconds = elapsed(capture);
        const blob = new Blob(chunks, { type: chunks[0]?.type || recorder.mimeType || mimeType });
        setDuration(milliseconds);
        setPhase("idle");
        if (blob.size > 0) onComplete(blob, milliseconds);
        else setError("No audio was captured. Try a longer recording.");
      };

      recorder.start(1000);
      setPhase("recording");

      let analyzer: AnalyserNode | undefined;
      try {
        capture.meter = new AudioContext();
        analyzer = capture.meter.createAnalyser();
        analyzer.fftSize = 256;
        capture.meter.createMediaStreamSource(stream).connect(analyzer);
        void capture.meter.resume().catch(() => undefined);
      } catch {
        // Recording still works if browser audio analysis is unavailable.
      }

      const samples = new Uint8Array(256);
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      capture.interval = window.setInterval(() => {
        if (recorder.state !== "recording") return;
        setDuration(elapsed(capture));
        if (!analyzer || motion.matches) return;
        analyzer.getByteTimeDomainData(samples);
        const peak = samples.reduce((maximum, value) => Math.max(maximum, Math.abs(value - 128)), 0);
        const amplitude = Math.min(1, peak / 64);
        setWaveform((values) => [...values.slice(-(waveformLength - 1)), amplitude]);
      }, 90);
    } catch (failure) {
      if (token !== request.current) return;
      if (current.current) {
        release(current.current);
        current.current = null;
      } else {
        stream?.getTracks().forEach((track) => track.stop());
      }
      setPhase("idle");
      setError(failure instanceof DOMException && failure.name === "NotAllowedError"
        ? "Microphone permission was denied. Allow access in your browser and try again."
        : "The microphone is unavailable. Check that an input is connected and try again.");
    }
  }

  function pauseOrResume() {
    const capture = current.current;
    if (!capture) return;
    if (capture.recorder.state === "recording") {
      capture.accumulated = elapsed(capture);
      capture.started = 0;
      capture.recorder.pause();
      setDuration(capture.accumulated);
      setPhase("paused");
    } else if (capture.recorder.state === "paused") {
      capture.started = performance.now();
      capture.recorder.resume();
      setPhase("recording");
    }
  }

  function stop() {
    const capture = current.current;
    if (!capture || capture.recorder.state === "inactive") return;
    capture.accumulated = elapsed(capture);
    capture.started = 0;
    capture.recorder.stop();
    setPhase("processing");
  }

  return { phase, duration, waveform, error, start, pauseOrResume, stop };
}
