import assert from "node:assert/strict";
import { test } from "node:test";
import { audioFilename, audioMimeType, audioSaveError } from "../src/features/recordings/audio.ts";

test("codec parameters are excluded from the stored MIME type and download extension", () => {
  for (const [reported, mime, extension] of [
    ["audio/webm;codecs=opus", "audio/webm", "webm"],
    ["Audio/MP4 ; codecs=mp4a.40.2", "audio/mp4", "m4a"],
    ["audio/ogg;codecs=opus", "audio/ogg", "ogg"],
  ]) {
    assert.equal(audioMimeType(reported), mime);
    assert.equal(audioFilename(123, reported), `helpnote-123.${extension}`);
    assert.equal(audioSaveError(new Blob(["sample"]), mime), undefined);
  }
});

test("unsupported and oversized recordings report why they require a local download", () => {
  assert.match(audioSaveError(new Blob(["sample"]), "audio/wav"), /format/);
  assert.equal(audioFilename(123, "audio/wav"), "helpnote-123.wav");

  const limit = 25 * 1024 * 1024;
  const clip = new Blob([new Uint8Array(limit)]);
  assert.equal(audioSaveError(clip, "audio/webm"), undefined);
  assert.match(audioSaveError(new Blob([clip, "x"]), "audio/webm"), /25 MB/);
});
