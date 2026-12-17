import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DISPLAY_NAME_DEFAULT, displayNameFromMetadata, validateDisplayName,
} from "../src/features/settings/display-name-model.ts";

test("display names support spaces, emoji, underscores, Unicode, punctuation and ZWJ emoji", () => {
  for (const input of ["Julia Kenneth", "Julia_Dev 💜", "J.Kenneth ✨", "👩🏾‍💻", "Élise_中文"]) {
    assert.deepEqual(validateDisplayName(input), {value:input,error:""});
  }
});
test("display names trim outer whitespace and reject empty, control and excessive values", () => {
  assert.deepEqual(validateDisplayName("  Julia 💻  "), {value:"Julia 💻",error:""});
  for(const input of ["", "    ", "a\nb", "a\u202Eb", "x".repeat(65), "💜".repeat(65)]) {
    assert.ok(validateDisplayName(input).error);
  }
  assert.equal(validateDisplayName("💜".repeat(64)).error,"");
});
test("missing or invalid metadata uses the approved default", () => {
  for(const input of [null, undefined, 1, "", "a\nb"]) assert.equal(displayNameFromMetadata(input),DISPLAY_NAME_DEFAULT);
  assert.equal(displayNameFromMetadata("Julia_Dev 💜"),"Julia_Dev 💜");
});
