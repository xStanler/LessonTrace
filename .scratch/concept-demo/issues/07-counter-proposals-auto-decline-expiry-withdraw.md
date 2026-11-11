# 07: Counter-proposals, auto-decline, expiry, withdraw

**What to build:** Complete the request flow. A tutor can answer a request with a Counter-proposal (an alternative slot that doesn't clash with their lessons, plus an optional message). The student accepts (booked at the new slot) or declines, after which the tutor approves or declines the original time. Approving any request auto-declines every other pending request overlapping the taken time, notifying those students. Unanswered requests expire. A student can withdraw a pending request.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] Lifecycle `pending` → `countered` → `approved` | `counter-declined` → `approved` | `declined` (contract tests)
- [ ] A Counter-proposal resets the expiry so the student has 48 h, capped at 2 days before the proposed lesson (contract test)
- [ ] Approving auto-declines competing overlapping requests with a notification to each student (contract test)
- [ ] Requests become `expired` once past expiry, using the fake clock (contract test)
- [ ] Withdraw sets `withdrawn`; only the requesting student can withdraw (contract test)
- [ ] Notifications for every transition
- [ ] Counter-proposal → student accepts → lesson booked (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
