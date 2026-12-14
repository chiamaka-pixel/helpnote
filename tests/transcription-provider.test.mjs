import assert from "node:assert/strict";
import { test } from "node:test";
import { selectTranscriptionProvider, transcribeAudio, transcriptionAvailability, validateTranscriptionMetadata } from "../src/features/recordings/transcription-server.ts";
import { detectedLanguageLabel } from "../src/features/recordings/transcription.ts";

const webm = new Blob([Uint8Array.of(0x1a, 0x45, 0xdf, 0xa3, 0x01)], { type: "audio/webm" });
const transcriptionUrl = "https://api.groq.com/openai/v1/audio/transcriptions";
const nativeFetch = globalThis.fetch;
const env = { GROQ_API_KEY: "groq-test-key" };
const groq = selectTranscriptionProvider(env).provider;

function mockTranscription(t, respond) {
  const fetch = t.mock.method(globalThis, "fetch", (url, options) => {
    // The SDK probes support for multipart upload streams using a data URL.
    if (String(url) === "data:,") return nativeFetch(url, options);
    assert.equal(String(url), transcriptionUrl);
    return respond(url, options);
  });
  return () => fetch.mock.calls.filter(({ arguments: [url] }) => String(url) === transcriptionUrl).length;
}

test("Groq is the default and an OpenAI key cannot enable or replace it", () => {
  assert.deepEqual(transcriptionAvailability(selectTranscriptionProvider({ OPENAI_API_KEY: "reserved" })), {
    configurationMessage: "Set GROQ_API_KEY on the server to enable transcription.",
  });
  assert.deepEqual(transcriptionAvailability(selectTranscriptionProvider({ ...env, TRANSCRIPTION_PROVIDER: "openai" })), {
    configurationMessage: "Set TRANSCRIPTION_PROVIDER=groq to enable AI transcription.",
  });
  assert.match(transcriptionAvailability(selectTranscriptionProvider({ ...env, GROQ_TRANSCRIPTION_MODEL: "unlisted" })).configurationMessage, /GROQ_TRANSCRIPTION_MODEL/);
  assert.deepEqual(transcriptionAvailability(selectTranscriptionProvider(env)), { providerName: "Groq" });
});

test("sends a named audio file directly to Groq with automatic language detection", async (t) => {
  const count = mockTranscription(t, async (url, options) => {
    const request = new Request(url, options);
    assert.equal(request.headers.get("authorization"), "Bearer groq-test-key");
    assert.equal(request.redirect, "error");
    const form = await request.formData();
    assert.equal(form.get("model"), "whisper-large-v3-turbo");
    assert.equal(form.get("response_format"), "verbose_json");
    assert.equal(form.get("language"), null);
    assert.equal(form.get("languages"), null);
    assert.equal(form.get("url"), null);
    const audio = form.get("file");
    assert.equal(audio.name, "recording.webm");
    assert.equal(audio.type, "audio/webm");
    assert.deepEqual(await audio.bytes(), await webm.bytes());
    return Response.json({ text: "Example provider response", language: "english" });
  });
  assert.deepEqual(await transcribeAudio(groq, webm, webm.size, webm.type), {
    content: "Example provider response", languages: ["english"],
  });
  assert.equal(detectedLanguageLabel("english"), "English");
  assert.equal(detectedLanguageLabel("yo"), "Yoruba");
  assert.equal(count(), 1);
});

test("uses an explicitly configured Groq model and accepts an absent language", async (t) => {
  const provider = selectTranscriptionProvider({ ...env, GROQ_TRANSCRIPTION_MODEL: "whisper-large-v3" }).provider;
  const count = mockTranscription(t, async (url, options) => {
    assert.equal((await new Request(url, options).formData()).get("model"), "whisper-large-v3");
    return Response.json({ text: "Transcript without language metadata" });
  });
  assert.deepEqual(await transcribeAudio(provider, webm, webm.size, webm.type), {
    content: "Transcript without language metadata", languages: [],
  });
  assert.equal(count(), 1);
});

test("rate limits, exhausted quotas and invalid credentials stop after one request each", async (t) => {
  let failure;
  const count = mockTranscription(t, () => Promise.resolve(Response.json({
    error: { code: failure.code, message: "private upstream detail" },
  }, { status: failure.upstreamStatus, headers: { "retry-after": "17" } })));
  for (failure of [
    { upstreamStatus: 429, code: "rate_limit_exceeded", status: 429, message: /free usage limit.*17 seconds/ },
    { upstreamStatus: 429, code: "insufficient_quota", status: 402, message: /quota is exhausted/ },
    { upstreamStatus: 401, code: "invalid_api_key", status: 503, message: /GROQ_API_KEY/ },
    { upstreamStatus: 504, code: "gateway_timeout", status: 504, message: /timed out/ },
  ]) {
    await assert.rejects(transcribeAudio(groq, webm, webm.size, webm.type), (error) => {
      assert.equal(error.status, failure.status);
      assert.match(error.message, failure.message);
      assert.doesNotMatch(error.message, /private upstream detail/);
      return true;
    });
  }
  assert.equal(count(), 4);
});

test("invalid metadata and incomplete audio stop before any provider call", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => { throw new Error("Unexpected network request"); });
  assert.doesNotThrow(() => validateTranscriptionMetadata(groq, 25_000_000, "audio/ogg"));
  assert.throws(() => validateTranscriptionMetadata(groq, 25_000_001, "audio/ogg"), { status: 413 });
  assert.throws(() => validateTranscriptionMetadata(groq, 10, "text/plain"), { status: 415 });
  await assert.rejects(transcribeAudio(groq, webm, webm.size + 1, webm.type), { status: 415 });
  await assert.rejects(transcribeAudio(groq, new Blob(["invalid"]), 7, "audio/webm"), { status: 415 });
  assert.equal(fetch.mock.callCount(), 0);
});
