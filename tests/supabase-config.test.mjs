import assert from "node:assert/strict";
import { test } from "node:test";
import { supabaseProjectOrigin } from "../src/lib/supabase/config.ts";

test("uses the same project origin for Supabase and the CSP", () => {
  assert.equal(supabaseProjectOrigin("https://fixture.supabase.co/"), "https://fixture.supabase.co");
  assert.equal(supabaseProjectOrigin("http://127.0.0.1:8198/"), "http://127.0.0.1:8198");
});

test("rejects endpoint paths and malformed URL values without echoing them", () => {
  for (const invalid of ["https://fixture.supabase.co/rest/v1/", "not-a-project-url", "https://fixture:placeholder@fixture.supabase.co"]) {
    assert.throws(() => supabaseProjectOrigin(invalid), (error) =>
      error.message.startsWith("NEXT_PUBLIC_SUPABASE_URL must be the Supabase project origin") &&
      !error.message.includes(invalid));
  }
});
