# Reminders and notifications

## In-app first

A reminder may be standalone or use a checked owner-qualified task, milestone, application, bill or academic event link. A proposed occurrence records the scheduled slot, assigned zone and due instant, plus acknowledged/snoozed/dismissed state. A unique key prevents repeated materialization across tabs. Acknowledge and snooze explicitly. Editing a source updates or cancels future derived occurrences only. Delivered history remains attributable. Users can disable a series or single occurrence.

Store local wall time and IANA zone for recurring schedules, timestamps in UTC for elapsed time, and dates for all-day reminders. Start with one-off, daily and weekly rules and bounded generation. Document daylight saving gap/fold handling even though the requested Africa/Lagos default does not currently switch clocks. Propose shift-forward for nonexistent local times and first occurrence for ambiguous times, subject to approval. On returning, fetch due reminders with a grace window and avoid silently losing past obligations.

The in-app agenda needs no external delivery. It refreshes on navigation, visibility change and a bounded interval while active. In-app reminders work when the app is open or revisited. Browser notification permission is optional and requested only by owner action.

## Shared Career and Events calendar

Project owner-qualified source dates and timed instants into the agenda with deterministic source-and-slot keys. Manual entries have their own IDs. Use each domain source date for display and scheduling. A source may have multiple reminders with distinct lead times. When edited, cancel or recompute future derived occurrences transactionally and keep acknowledgments/history. Keep archive, cancellation, snooze, overdue and completed states explicit.

Supported Career slots include job, internship and SIWES deadlines, expected responses, outreach/follow-ups, interviews and assessments, offer decisions and CV reviews. Events add start dates, registration, hackathon submission and meetings, preparation, scholarship/fellowship deadlines and certificate expiry. Convert date-only deadlines using the owner’s configured display timezone. Preserve source IANA zone for timed events and render both zones when useful. Keep unknown dates out of scheduled views. Test in-app operation after reload, recurrence, source edits, two active tabs and timezone changes. [Career specification](CAREER_AND_CV_SPECIFICATION.md)

## Optional closed-app delivery

Evaluate Web Push through an HTTPS service worker plus a server or hosted scheduler. The worker receives push, displays a generic “HelpNote reminder”, and opens a protected workspace route. Browser support, OS rules, connectivity and permission mean delivery is best effort. Push endpoints are credentials in practice. Store them privately, redact logs, register/revoke by session, handle expired subscriptions, and rate-limit sending.

Persist a small delivery queue with unique occurrence/channel/subscription, short transactional claims, retry cutoff and dead-letter status. Authenticate dispatch with a server-only secret, bound the scan, and retry only idempotent dispatch work. Report sent-to-service separately from visible receipt. Pause external delivery on quota failure and keep in-app due items. Vercel Hobby Cron Jobs allow daily execution with hour-level precision, which cannot support timely reminders. Supabase Cron is a candidate only after quota, facilities and operational behavior are confirmed. No external scheduler or SMTP dependency for in-app reminders. [Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API) · [Supabase Cron](https://supabase.com/docs/guides/cron) · [Vercel Cron limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing)

Test clock shifts, recurrence exceptions, reminder edits, restarts, retries, duplicate suppression and permission revocation. Claim closed-app delivery only after real supported-device tests.
