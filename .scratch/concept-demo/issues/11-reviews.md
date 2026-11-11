# 11: Reviews

**What to build:** A student can leave one Review per tutor (1–5 stars, optional text) and edit it later, once they have a completed Booking with that tutor: a completed single lesson, or a Lesson Series with 5 completed lessons, or a cancelled series with at least one completed lesson. Rating updates on the Tutor Profile and in search.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] Eligibility rules for single lessons, 5-lesson series and cancelled series (contract tests)
- [ ] Not eligible → typed error; only students can review (contract tests)
- [ ] One Review per student–tutor pair; a second submission edits it (contract test)
- [ ] Rating recalculates as the average (contract test)
- [ ] No tutor replies
- [ ] Student with a completed lesson writes a Review → it shows on the Tutor Profile (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
