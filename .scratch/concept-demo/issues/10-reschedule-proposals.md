# 10: Reschedule Proposals

**What to build:** Either side can send a Reschedule Proposal for a scheduled lesson, including filling a date skipped from a Lesson Series. The other side accepts (the lesson moves) or declines (the original stays). An accepted reschedule never counts as a Late Cancellation, even inside 2 days.

**Blocked by:** 08

**Status:** resolved

- [x] A proposed time must not clash with the tutor's scheduled lessons; a student-proposed time must also be inside Availability; minimum notice does not apply (contract tests)
- [x] Accept moves the lesson; decline leaves it unchanged (contract tests)
- [x] An accepted reschedule inside 2 days does not change the Late Cancellation count (contract test)
- [x] A pending Reschedule Proposal lapses when the lesson starts (contract test)
- [x] Filling a skipped series date creates a lesson in that series (contract test)
- [x] Messages and notifications attached to the proposal

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- Done on `ticket/10-reschedule-proposals`. Rules live in `mock/reschedule.ts`; slot checks reuse `slotValidity` through the new `proposedSlotProblem` (grid, after now and within the 8-week horizon, no minimum notice; Availability only for the student; the lesson being moved doesn't clash with itself).
- New operations: `proposeReschedule` (target is a lesson or a skipped series date), `getRescheduleStarts`, `acceptRescheduleProposal`, `declineRescheduleProposal`, `listRescheduleProposals`. New error codes `outside-reschedule-window`, `reschedule-proposal-already-pending`, `reschedule-proposal-not-pending`; notifications `reschedule-proposed`/`-accepted`/`-declined` (with `rescheduleProposalId`). Mock state version 9.
- Defaults filled in: one pending proposal per lesson; only the other side answers; a pending proposal lapses at the earlier of the lesson start and the proposed time (a skipped date at the proposed time), or when its lesson is cancelled; accepting re-checks the slot. Filling a skipped date removes it from `skippedStarts`.
- UI: "Propozycje zmiany terminu" section on both dashboards, a "Zaproponuj inny termin" action on upcoming lessons and a fill action per skipped series date. Theme tokens only.
- Known gaps: the proposer can't withdraw a pending proposal; accepting doesn't auto-decline pending Lesson Requests for the new time (they fail with `slot-unavailable` on approval); the demo seed has no proposals.
