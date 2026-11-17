# 13: Recording Consent warnings and lesson room placeholder

**What to build:** When either side has no Recording Consent, both are warned at booking time (on the request flow and in the request seen by the tutor) and again before the lesson (on the upcoming lesson and on entering the room) that it won't be recorded and there will be no Lesson Notes or Quiz, at the same price. Upcoming lessons have a "Join lesson" button that opens a placeholder lesson room.

**Blocked by:** 06, 12

**Status:** resolved

- [x] Each Lesson exposes whether it will be recorded (both consents), recomputed when consent changes before the lesson (contract test)
- [x] Warnings appear at booking time and before the lesson for both sides
- [x] "Join lesson" opens a placeholder room for the lesson's tutor and student only
- [x] Seed includes a user without Recording Consent
- [x] Booking with a non-consenting tutor shows the warning (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- Implemented. `LessonView.recorded` and `LessonRequestView.recorded` (both consents) follow consent changes until the lesson starts; `updateRecordingConsent` first settles `Lesson.recorded` on already-started lessons (`mock/recording.ts`). New operations: `wouldLessonsBeRecorded(tutorId)` (booking-form warning) and `enterLessonRoom(lessonId)` (`mock/lessonRoom.ts`; tutor and student only, `not-found` otherwise, new code `lesson-not-scheduled` once ended or cancelled). Warnings via `<RecordingWarning>` (role note) on the booking form, pending requests, upcoming lessons and the room. Room route `/lekcje/:lessonId/pokoj` (`LessonRoomPage`). Contract tests in `contract/recording.contract.ts`; app test `journeys/recording-consent.test.tsx`.
- Seed: Katarzyna Wiśniewska (tutor) and Kacper Szymański (student) already had no Recording Consent, so the seed was not changed. Known gap: demo personas have no seeded upcoming lessons yet, so "Dołącz do lekcji" only shows after a booking (ticket 15). Seeded past lessons can set `recorded` explicitly (useful for ticket 14).
