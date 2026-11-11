# 10: Reschedule Proposals

**What to build:** Either side can send a Reschedule Proposal for a scheduled lesson, including filling a date skipped from a Lesson Series. The other side accepts (the lesson moves) or declines (the original stays). An accepted reschedule never counts as a Late Cancellation, even inside 2 days.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] A proposed time must not clash with the tutor's scheduled lessons; a student-proposed time must also be inside Availability; minimum notice does not apply (contract tests)
- [ ] Accept moves the lesson; decline leaves it unchanged (contract tests)
- [ ] An accepted reschedule inside 2 days does not change the Late Cancellation count (contract test)
- [ ] A pending Reschedule Proposal lapses when the lesson starts (contract test)
- [ ] Filling a skipped series date creates a lesson in that series (contract test)
- [ ] Messages and notifications attached to the proposal

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
