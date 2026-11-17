# 05: Lesson Request: student side

**What to build:** A logged-in student on a Tutor Profile can request a one-time lesson. They choose an Offering and Level, a length from those the Offering allows (seeing the price = hourly rate × length / 60) and a start time on the calendar, and can add an optional message. A visitor who isn't logged in is sent to log in first. The student sees the pending Lesson Request in their Student Dashboard. The tutor gets a notification and sees the request (read-only for now) in their Tutor Dashboard.

**Blocked by:** 03, 04

**Status:** resolved

- [x] Slot validity: start on a 15-minute grid, the whole lesson inside one Availability window, no overlap with the tutor's scheduled lessons; pending requests don't block slots (contract tests)
- [x] Requests are rejected if less than 3 days ahead or more than 8 weeks ahead (contract tests, using the fake clock)
- [x] Price is computed from the Offering and length (contract test)
- [x] A new request is `pending` with an expiry stored (the earlier of creation + 48 h and lesson start − 2 days), and the tutor receives a notification (contract test)
- [x] Booking a slot while logged out redirects to log in
- [x] Student sends a request and sees it pending; the tutor sees it in their dashboard (app test)
- [x] Mobile-first booking flow

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `ticket/05-lesson-request-student-side`. New `DataSource` operations: `getRequestableStarts` (a week of valid 15-minute start times for a tutor and length, paged like the calendar; the booking picker uses it so the UI never decides slot validity), `createLessonRequest` (students only; one-time) and `listLessonRequests` (sent as student and received as tutor, newest first, names resolved). Rules live in `mock/requests.ts` and `mock/slotValidity.ts`: grid in Warsaw time, the whole lesson inside one Availability window, no overlap with occupying lessons, pending requests never block, at least 3 days / at most 8 weeks ahead (`outside-booking-window`), Offering/Level/length checks (`invalid-lesson-request`, new code). The request stores price, an optional trimmed message and `expiresAt`. A `lesson-request-received` Notification (with `lessonRequestId`) goes to the tutor. Week paging moved into `bookingWindow.ts` (`bookingWeek`), shared with the calendar. `MockState`/`Seed` gained `lessonRequests` (state version 5). UI: a "Zarezerwuj lekcję" section on the Tutor Profile; a visitor who picks a time goes to `/zaloguj?powrot=…` and comes back. Pending requests show read-only in both dashboards. Error codes map to Polish in `app/domainErrorMessages.ts`. Added shadcn `textarea` with the `cn` import fixed. Known gaps: expiry is stored but not yet applied on read (ticket 07); no seeded requests (ticket 15); the pages use theme tokens only and weren't checked by eye in a browser.
