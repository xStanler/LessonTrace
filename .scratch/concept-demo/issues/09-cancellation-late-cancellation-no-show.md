# 09: Cancellation, Late Cancellation, No-show

**What to build:** Either side can cancel a lesson more than 2 days before it starts. Inside 2 days, the tutor can cancel immediately (a Late Cancellation, counted on their Tutor Profile), while the student sends a late-cancellation request the tutor approves (`late-cancelled`, not counted against the tutor) or declines (the lesson stays scheduled). Cancelling one series lesson leaves the series running; cancelling the series removes all its future lessons. From 15 minutes after the start, the tutor can mark a No-show, visible only to that tutor and student.

**Blocked by:** 08

**Status:** ready-for-agent

- [ ] Cancel more than 2 days ahead by either side → `cancelled` (contract test)
- [ ] Tutor cancel inside 2 days → `late-cancelled` and the public Late Cancellation count increases (contract test)
- [ ] Student inside 2 days → late-cancellation request; approve → `late-cancelled` (not counted for the tutor); decline → stays `scheduled` (contract tests)
- [ ] A pending late-cancellation request lapses when the lesson starts (contract test)
- [ ] Cancel a single series lesson vs the whole series (contract tests)
- [ ] No-show is only allowed for the lesson's tutor and only 15+ minutes after the start (contract test)
- [ ] Notifications for each event; the Late Cancellation count is visible on the Tutor Profile

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
