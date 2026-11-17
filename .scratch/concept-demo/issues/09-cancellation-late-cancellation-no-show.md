# 09: Cancellation, Late Cancellation, No-show

**What to build:** Either side can cancel a lesson more than 2 days before it starts. Inside 2 days, the tutor can cancel immediately (a Late Cancellation, counted on their Tutor Profile), while the student sends a late-cancellation request the tutor approves (`late-cancelled`, not counted against the tutor) or declines (the lesson stays scheduled). Cancelling one series lesson leaves the series running; cancelling the series removes all its future lessons. From 15 minutes after the start, the tutor can mark a No-show, visible only to that tutor and student.

**Blocked by:** 08

**Status:** resolved

- [x] Cancel more than 2 days ahead by either side → `cancelled` (contract test)
- [x] Tutor cancel inside 2 days → `late-cancelled` and the public Late Cancellation count increases (contract test)
- [x] Student inside 2 days → late-cancellation request; approve → `late-cancelled` (not counted for the tutor); decline → stays `scheduled` (contract tests)
- [x] A pending late-cancellation request lapses when the lesson starts (contract test)
- [x] Cancel a single series lesson vs the whole series (contract tests)
- [x] No-show is only allowed for the lesson's tutor and only 15+ minutes after the start (contract test)
- [x] Notifications for each event; the Late Cancellation count is visible on the Tutor Profile

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

**Done (implementer):**
- Rules are in `mock/cancellation.ts`, with the timing rules in `mock/cancellationPolicy.ts`.
- New operations: `cancelLesson`, `requestLateCancellation`, `listLateCancellationRequests`, `approveLateCancellationRequest`, `declineLateCancellationRequest`, `cancelLessonSeries` and `markNoShow`. Seven notification types and seven error codes come with them.
- `LessonView` gains `cancellation` (`cancel` | `late-cancel` | `request-late-cancellation` | null) and `canMarkNoShow`, worked out for the session user, so the UI never applies the 2-day or 15-minute rules itself.
- A series Booking gains `cancelledAt`/`cancelledBy`, and `LessonSeriesView.status` is `active` | `ended` | `cancelled`.
- Cancelling a series removes its lessons that haven't started. It also stops the rolling top-up, and lapses Reschedule Proposals for its lessons and skipped dates (a small change in `reschedule.ts`).
- Mock state version is 11.
- UI: cancel, late-cancellation request and No-show actions next to "reschedule"; a "Prośby o odwołanie lekcji" section (tutor); "Twoje prośby o odwołanie lekcji" (student, shown only when it has requests); "Zakończ cykl" on series.

**Known gaps:**
- A tutor cancelling a whole series inside 2 days of its next lesson isn't counted as a Late Cancellation. The spec only says the future lessons are removed.
- A late-cancellation request whose lesson was removed with its series disappears from the lists.
- Pending late-cancellation requests lapse silently (no notification).
- The demo seed has no late-cancellation requests yet (ticket 15).
