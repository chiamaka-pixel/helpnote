import assert from "node:assert/strict";
import { test } from "node:test";
import { appendNoteText, textDocument } from "../src/components/workspace/note-text.ts";
import {
  boundedScale, documentFormat, pdfPageText, scannerLimits, validateFileSize, validateImageDimensions,
} from "../src/features/scanner/document.ts";

test("validates the file signature and rejects oversized images before decoding", () => {
  const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 5, 0, 0, 0, 4, 0]);
  assert.equal(documentFormat(png), "png");
  assert.deepEqual(validateImageDimensions(png, "png"), { width: 1280, height: 1024 });
  assert.throws(() => validateImageDimensions(png.subarray(0, 12), "png"), /damaged/);
  new DataView(png.buffer).setUint32(16, 35_000);
  assert.throws(() => validateImageDimensions(png, "png"), /too large/);
  assert.throws(() => documentFormat(new TextEncoder().encode("not a document")), /Choose a JPEG/);
  assert.equal(documentFormat(new TextEncoder().encode("%PDF-1.7")), "pdf");
  assert.throws(() => validateFileSize(scannerLimits.fileBytes + 1), /under 15 MB/);
  assert.throws(() => validateFileSize(0), /empty/);
});

test("bounds the working image by both edge length and pixel area", () => {
  for (const [width, height] of [[6000, 4000], [15000, 900], [12, 24]]) {
    const scale = boundedScale(width, height, scannerLimits.ocrEdge, scannerLimits.ocrPixels);
    assert.ok(Math.max(width, height) * scale <= scannerLimits.ocrEdge);
    assert.ok(width * height * scale ** 2 <= scannerLimits.ocrPixels + .01);
  }
});

test("reconstructs PDF text without losing word spacing or paragraph separation", () => {
  const item = (str, x, y, hasEOL = false) => ({ str, transform: [12, 0, 0, 12, x, y], height: 12, width: 15, hasEOL });
  assert.equal(pdfPageText([
    item("Map", 20, 200), item("room", 39, 200, true), item("Tuesday", 20, 186), item("Bird report", 20, 154),
  ]), "Map room\nTuesday\n\nBird report");
});

test("appends import text without flattening the existing rich document", () => {
  const heading = { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Existing" }] };
  const checklist = { type: "taskList", content: [{ type: "taskItem", attrs: { checked: true }, content: [{ type: "paragraph" }] }] };
  const record = appendNoteText({ type: "doc", content: [heading, checklist] }, "Existing", "First\n\nSecond");
  assert.deepEqual(record.document.content, [heading, checklist, { type: "paragraph" }, ...textDocument("First\n\nSecond").content]);
  assert.equal(record.text, "Existing\n\nFirst\n\nSecond");
  assert.deepEqual(appendNoteText(undefined, "Older text", "Extra").document, textDocument("Older text\n\nExtra"));
});
