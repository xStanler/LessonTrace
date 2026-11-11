# 06: Lesson Request: tutor approves or declines

**What to build:** A tutor can approve or decline (with an optional message) a pending one-time Lesson Request. Approving creates a Booking and a scheduled Lesson that appears in both the tutor's and the student's schedules and turns the slot "booked" on the Tutor Profile calendar. The student is notified either way. Lessons whose end time has passed show as completed in past lessons.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Approve creates a Booking + Lesson with price and status `scheduled`; decline sets the request `declined` (contract tests)
- [ ] Only the request's tutor can approve or decline (contract test)
- [ ] A Lesson becomes `completed` once its end has passed, worked out from the clock (contract test)
- [ ] The approved slot shows as booked on the profile calendar without revealing the student
- [ ] Messages attached to the request are shown next to it
- [ ] Student requests → switch to tutor → approve → the lesson appears in both schedules (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
