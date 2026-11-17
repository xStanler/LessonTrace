# 06: Lesson Request: tutor approves or declines

**What to build:** A tutor can approve or decline (with an optional message) a pending one-time Lesson Request. Approving creates a Booking and a scheduled Lesson that appears in both the tutor's and the student's schedules and turns the slot "booked" on the Tutor Profile calendar. The student is notified either way. Lessons whose end time has passed show as completed in past lessons.

**Blocked by:** 05

**Status:** resolved

- [x] Approve creates a Booking + Lesson with price and status `scheduled`; decline sets the request `declined` (contract tests)
- [x] Only the request's tutor can approve or decline (contract test)
- [x] A Lesson becomes `completed` once its end has passed, worked out from the clock (contract test)
- [x] The approved slot shows as booked on the profile calendar without revealing the student
- [x] Messages attached to the request are shown next to it
- [x] Student requests → switch to tutor → approve → the lesson appears in both schedules (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `ticket/06-lesson-request-tutor-approve-decline`. New `DataSource` operations: `approveLessonRequest` (returns the approved request, a single-lesson `Booking` and its `scheduled` Lesson, priced like the request), `declineLessonRequest(id, message?)` and `listLessons` (both sides, time order, names resolved as `LessonView`). Only the request's tutor may answer (students get `not-allowed-for-role`, other tutors `not-found`); an answered request rejects with the new code `lesson-request-not-pending`; approving over a now-overlapping scheduled lesson rejects with `slot-unavailable` (overlap check extracted into `slotValidity.overlapsScheduledLesson`). Lessons read as `completed` once their end has passed (`mock/lessons.ts`, from the clock). Requests gained `messages` (attached later, e.g. the tutor's decline note) next to the student's `message`. Notifications `lesson-request-approved` / `lesson-request-declined` go to the student. `MockState`/`Seed` gained `bookings`; state version 6. UI: `dashboard/BookingSections.tsx` adds approve/decline (with optional message) to the Tutor Dashboard plus "Twój grafik" and "Minione lekcje"; the Student Dashboard shows upcoming lessons, "Twoje prośby o lekcje" (every request with status and messages) and past lessons. Known gaps: expiry and auto-decline of competing requests are ticket 07; cancelled lessons aren't listed anywhere yet (ticket 09); seeded lessons have no Booking (ticket 15); pages use theme tokens only and weren't checked by eye in a browser.
