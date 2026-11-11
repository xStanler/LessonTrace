# 14: Mock Lesson Notes, Quiz, Quiz Result

**What to build:** Past recorded lessons in the seed carry static mock Lesson Notes (in Polish, visible to both tutor and student) and a multiple-choice Quiz. The student takes the Quiz and it's graded automatically. The tutor sees the Quiz Result (each question, the student's answer, right or wrong). Past lessons that weren't recorded show "no notes for this lesson".

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] Get Lesson Notes / get Quiz / submit answers / get Quiz Result operations, only for that lesson's tutor and student (contract tests)
- [ ] Grading compares answers with the stored correct answers; only the student submits; the tutor reads the result (contract tests)
- [ ] Unrecorded lessons return no notes and the UI explains why
- [ ] Student Dashboard lists past lessons with links to Lesson Notes and the Quiz
- [ ] Student takes a Quiz → switch to tutor → sees the Quiz Result (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
