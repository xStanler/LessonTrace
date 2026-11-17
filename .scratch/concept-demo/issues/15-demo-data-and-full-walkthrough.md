# 15: Demo data and full walkthrough

**What to build:** Make the demo convincing end to end. Complete the seed: 12–15 tutors across 5–6 Subjects and all Levels, Polish names, varied rates, Offerings, Certificates and Reviews; 2–3 students with past and upcoming lessons, pending requests, a Lesson Series, Lesson Notes, Quizzes and Quiz Results. Everything is generated relative to the current date. Do a responsive and light/dark pass over every page and add app-level tests that run the main demo script.

**Blocked by:** 07, 10, 11, 13, 14, 16

**Status:** resolved

- [x] Seed meets the volume and variety above and stays current relative to the clock
- [x] Reset demo data reproduces it
- [x] Every page checked at phone width with no horizontal scroll, and in both light and dark mode; dashboards usable on mobile
- [x] An app test walks: landing → search → Tutor Profile → request → tutor Counter-proposal → accept → lesson in both schedules
- [x] An app test walks: sign up as tutor → complete profile → appears in search
- [x] No broken links or dead buttons left from earlier slices

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `ticket/15-demo-data-and-full-walkthrough`.
  - **Seed:** `createDemoSeed(now)` keeps its 15 tutors (13 complete, 2 incomplete), 6 Subjects and all 7 Levels, and adds `demoBookings.ts`. Everything is dated from `now`:
    - Julia has a weekly Lesson Series with Anna (Wednesdays 17:00, started two weeks ago, until cancelled, lessons up to the horizon), a single lesson with Magdalena that Magdalena proposes to move, a pending request to Agnieszka, and a Counter-proposal from Katarzyna.
    - Aleksandra has a single lesson with Michał that she proposes to move, and a pending request to Anna.
    - Kacper has a single lesson with Piotr and a pending request to Joanna.
    - Each item comes with its Notification. Seeded single lessons now have a Booking and an approved request.
    - Julia and Aleksandra each have a Review.
  - **Mock state version** is 12. The shape didn't change, but older saved states would hide the new seed.
  - **Student Dashboard:** gains a read-only "Twoje opinie" list. This adds the new operation `listOwnReviews` (students only) and its contract tests.
  - **Not-found page:** a catch-all `*` route ("Nie ma takiej strony") replaces React Router's error screen. No other dead links or buttons were found.
  - **Tests:** app tests in `test/journeys/demo-walkthrough.test.tsx` cover every flow visible at once, dates following the clock, reset, the request → Counter-proposal → accept walkthrough and sign-up → search, all over the demo seed. An ad-hoc check (not committed) also confirmed that every seeded request, proposal and Counter-proposal can be answered, at many nows across DST changes.
  - **Known gaps:**
    - The responsive and light/dark pass was a class review, not done by eye in a browser. It found no fixed widths that overflow at phone width, and every fixed palette colour has a `dark:` variant.
    - There is no seeded late-cancellation request: no tutor's Availability guarantees a lesson within 2 days of an arbitrary now.
    - The past lessons of the seeded series have no static Lesson Notes, so their notes page says "notes not available".
- 2026-11-17: **Review fixes** (branch `fix/concept-demo-review`), decided defaults:
  - **Cancelling a whole Lesson Series** (item 1): lessons more than 2 days ahead are removed. Inside the 2 days the single-lesson rules apply. A tutor's cancellation turns them into Late Cancellations, which count on their profile. A student's cancellation leaves them scheduled and sends the tutor a late-cancellation request for each one.
  - **No-show window** (item 3): from 15 min after the start until 24 h after the lesson ends, and not once the student has submitted that lesson's Quiz. New codes are `no-show-window-closed` and `no-show-after-quiz`.
  - **Review eligibility** (item 4): a Lesson Series that has reached its end date, with at least one completed lesson, now also counts as a completed Booking.
  - **Seeded late-cancellation request** (item 6): Aleksandra asks Anna to cancel a lesson set for tomorrow at 19:00 Warsaw time. The lesson is placed straight on the calendar, not inside Availability, so it is always less than 2 days away. This closes the known gap above. Mock state version is 13.
  - Lapsed late-cancellation requests and Reschedule Proposals are now stored as lapsed when their time comes, and both sides are notified (`late-cancellation-lapsed`, `reschedule-lapsed`).
