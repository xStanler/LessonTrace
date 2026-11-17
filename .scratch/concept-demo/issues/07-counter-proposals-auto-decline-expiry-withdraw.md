# 07: Counter-proposals, auto-decline, expiry, withdraw

**What to build:** Complete the request flow. A tutor can answer a request with a Counter-proposal (an alternative slot that doesn't clash with their lessons, plus an optional message). The student accepts (booked at the new slot) or declines, after which the tutor approves or declines the original time. Approving any request auto-declines every other pending request overlapping the taken time, notifying those students. Unanswered requests expire. A student can withdraw a pending request.

**Blocked by:** 06

**Status:** resolved

- [x] Lifecycle `pending` → `countered` → `approved` | `counter-declined` → `approved` | `declined` (contract tests)
- [x] A Counter-proposal resets the expiry so the student has 48 h, capped at 2 days before the proposed lesson (contract test)
- [x] Approving auto-declines competing overlapping requests with a notification to each student (contract test)
- [x] Requests become `expired` once past expiry, using the fake clock (contract test)
- [x] Withdraw sets `withdrawn`; only the requesting student can withdraw (contract test)
- [x] Notifications for every transition
- [x] Counter-proposal → student accepts → lesson booked (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

**Implemented.** New operations `sendCounterProposal`, `acceptCounterProposal`, `declineCounterProposal` and `withdrawLessonRequest`. `approveLessonRequest` and `declineLessonRequest` also answer a `counter-declined` request at its original time. Expiry runs in the mock's clock catch-up before every operation (`expireLessonRequests`) and notifies both sides, dated at the expiry. New notification types: `counter-proposal-received`, `counter-proposal-accepted`, `counter-proposal-declined`, `lesson-request-withdrawn` and `lesson-request-expired`. New error code `lesson-request-not-countered`. Mock state version is 10 (after merging ticket 10, which took 9). Contract tests are in `contract/requestLifecycle.contract.ts`, the app journeys in `test/journeys/counter-proposal.test.tsx`. On the dashboards, the tutor gets "Zaproponuj inny termin" (a date and time form), and the student gets "Przyjmij termin" / "Odrzuć termin" and "Wycofaj prośbę".

Defaults chosen where the spec is silent:
- A Counter-proposal slot follows ticket 10's tutor rules (`slotValidity.proposedSlotProblem`: 15-minute grid, clear of the tutor's lessons, Availability not required) plus the Lesson Request booking window (3 days to 8 weeks), since the spec exempts only Reschedule Proposals from minimum notice. That way the student's 48 h answer window never lands after the lesson. For a series request it moves the whole weekly pattern and keeps the end date (`invalid-series-end-date` if the proposal starts after it).
- After the student declines a Counter-proposal, the tutor gets a fresh 48 h (capped at 2 days before the original lesson) before the request expires.
- Auto-decline covers every open request: pending and counter-declined ones at their own time, countered ones at their proposed time. Accepting a Counter-proposal auto-declines like an approval.
- Withdraw is allowed only while `pending`.

Known gap: the demo seed has no requests yet (ticket 15).
