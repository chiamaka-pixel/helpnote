import type { AuthError } from "@supabase/supabase-js";

const safeCodes = new Set([
  "captcha_failed", "email_not_confirmed", "email_provider_disabled", "invalid_credentials",
  "over_request_rate_limit", "provider_disabled", "unexpected_failure", "user_banned",
  "user_not_found", "validation_failed",
]);

const safeMessages = new Set([
  "Invalid login credentials", "Email not confirmed", "Email logins are disabled",
  "Invalid API key", "User is banned", "User not found", "captcha verification process failed",
  "Request rate limit reached", "fetch failed", "Not Found",
]);

export function logSignIn(stage: "rejected" | "owner_denied" | "session_created", error?: AuthError) {
  if (process.env.NODE_ENV !== "development" || process.env.HELPNOTE_AUTH_DEBUG !== "1") return;

  // Upstream errors can contain request data. Only emit known static values.
  console.info("[helpnote/auth]", {
    stage,
    ...(error && {
      status: error.status,
      code: error.code && (safeCodes.has(error.code) ? error.code : "[redacted]"),
      message: safeMessages.has(error.message) ? error.message : "[redacted]",
    }),
  });
}
