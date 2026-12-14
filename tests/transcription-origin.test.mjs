import assert from "node:assert/strict";
import { test } from "node:test";
import { isSameOrigin } from "../src/features/recordings/transcription-origin.ts";

test("transcription accepts the workspace origin at HTTPS termination and on local HTTP", () => {
  assert.ok(isSameOrigin(new Request("http://internal/api", { headers: {
    origin: "https://helpnote.example", "x-forwarded-host": "helpnote.example", "x-forwarded-proto": "https", "sec-fetch-site": "same-origin",
  } })));
  assert.ok(isSameOrigin(new Request("http://localhost:3000/api", { headers: { origin: "http://localhost:3000" } })));
});

test("transcription rejects cross-origin, cross-scheme and malformed forwarded values", () => {
  const allowed = "https://helpnote.example";
  for (const headers of [
    {},
    { origin: "http://helpnote.example" },
    { origin: "https://elsewhere.example" },
    { origin: `${allowed}/` },
    { origin: allowed, "x-forwarded-host": "helpnote.example,elsewhere.example" },
    { origin: allowed, "sec-fetch-site": "same-site" },
  ]) assert.equal(isSameOrigin(new Request(allowed + "/api", { headers })), false);
});
