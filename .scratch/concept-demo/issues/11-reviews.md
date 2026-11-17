# 11: Reviews

**What to build:** A student can leave one Review per tutor (1–5 stars, optional text) and edit it later, once they have a completed Booking with that tutor: a completed single lesson, or a Lesson Series with 5 completed lessons, or a cancelled series with at least one completed lesson. Rating updates on the Tutor Profile and in search.

**Blocked by:** 09

**Status:** resolved

- [x] Eligibility rules for single lessons, 5-lesson series and cancelled series (contract tests)
- [x] Not eligible → typed error; only students can review (contract tests)
- [x] One Review per student–tutor pair; a second submission edits it (contract test)
- [x] Rating recalculates as the average (contract test)
- [x] No tutor replies
- [x] Student with a completed lesson writes a Review → it shows on the Tutor Profile (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

**Implementer (ticket 11):** New DataSource operations `getReviewEligibility(tutorId)` and `saveReview(tutorId, { stars, text })`, rules in `mock/reviews.ts`. Eligible after a completed single lesson (seeded lessons without a Booking count as single), a Lesson Series with 5 completed lessons, or a cancelled series with at least one; cancelled, late-cancelled and No-show lessons never count. A second save edits the one Review per pair (`createdAt` kept); blank text is stored as null. New error code `invalid-review-stars` (whole 1–5). Students only. Rating stays derived, so the Tutor Profile and search follow at once. The Tutor Profile has a "Twoja opinia" section for logged-in students (star radios, optional text, "Wystaw opinię" / "Zapisz zmiany"); `useTutorProfile` takes a `revision` to re-read after saving. No tutor replies. No state version bump (shape unchanged). Contract tests in `contract/reviews.contract.ts`, app test in `test/journeys/reviews.test.tsx`. Known gap: the Student Dashboard has no Reviews list yet; reviewing happens on the Tutor Profile.
