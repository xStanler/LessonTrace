# 13: Recording Consent warnings and lesson room placeholder

**What to build:** When either side has no Recording Consent, both are warned at booking time (on the request flow and in the request seen by the tutor) and again before the lesson (on the upcoming lesson and on entering the room) that it won't be recorded and there will be no Lesson Notes or Quiz, at the same price. Upcoming lessons have a "Join lesson" button that opens a placeholder lesson room.

**Blocked by:** 06, 12

**Status:** ready-for-agent

- [ ] Each Lesson exposes whether it will be recorded (both consents), recomputed when consent changes before the lesson (contract test)
- [ ] Warnings appear at booking time and before the lesson for both sides
- [ ] "Join lesson" opens a placeholder room for the lesson's tutor and student only
- [ ] Seed includes a user without Recording Consent
- [ ] Booking with a non-consenting tutor shows the warning (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
