# 08: Lesson Series

**What to build:** A student can request a weekly Lesson Series (same weekday and time) with an end date or "until cancelled", starting within 8 weeks. When approving, the tutor sees which dates clash with existing lessons and approves the series with those dates skipped. The series and its upcoming lessons appear in both dashboards.

**Blocked by:** 06

**Status:** resolved

- [x] Series requests follow the same slot, notice and expiry rules, based on the first lesson (contract tests)
- [x] A series must start within 8 weeks; the end date is optional (contract tests)
- [x] Approval reports clashing dates and creates lessons only for non-clashing dates (contract test)
- [x] Open-ended series produce lessons on a rolling basis without a fixed end (contract test)
- [x] Competing-request auto-decline also applies to series slots (contract test)
- [x] Student requests a series → tutor approves with a clash skipped → series visible in both dashboards (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `ticket/08-lesson-series`. `createLessonRequest` takes `series: { endDate | null }`; the request stores a `series` pattern (weekday, local time, first date, end date). The first lesson goes through the usual `slotValidity`/notice/horizon/expiry rules; a bad end date rejects with the new code `invalid-series-end-date`. Pending series views carry `clashingStarts`; `approveLessonRequest` returns `skippedStarts`. `Booking` is now a union (`single` | `series`, with `series.skippedStarts` and `scheduledThrough`). A series with an end date gets all its lessons at approval; one until cancelled gets them up to the 8-week horizon, then on a rolling basis (`topUpLessonSeries`, run by the mock before every operation). Rules live in `mock/lessonSeries.ts`. New operation `listLessonSeries`. **Auto-decline is implemented for every approval** (ticket 07 can build on `competingRequests` in `mock/requests.ts`): a pending one-time request loses if it overlaps a taken lesson; a series request loses if its first lesson does, or, when a series was approved, if any of its dates does. New notification `lesson-request-auto-declined`. Mock state version 8. UI: one-time/weekly choice on the booking form, series details and clashes on requests, "Cykle lekcji" / "Twoje cykle lekcji" dashboard sections. Known gaps: cancelling a series (ticket 09) must stop the rolling top-up; rescheduling a skipped date is ticket 10; no seeded series (ticket 15); pages use theme tokens (amber with `dark:` variants) and weren't checked by eye in a browser.
