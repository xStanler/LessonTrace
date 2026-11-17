# 14: Mock Lesson Notes, Quiz, Quiz Result

**What to build:** Past recorded lessons in the seed carry static mock Lesson Notes (in Polish, visible to both tutor and student) and a multiple-choice Quiz. The student takes the Quiz and it's graded automatically. The tutor sees the Quiz Result (each question, the student's answer, right or wrong). Past lessons that weren't recorded show "no notes for this lesson".

**Blocked by:** 06

**Status:** resolved

- [x] Get Lesson Notes / get Quiz / submit answers / get Quiz Result operations, only for that lesson's tutor and student (contract tests)
- [x] Grading compares answers with the stored correct answers; only the student submits; the tutor reads the result (contract tests)
- [x] Unrecorded lessons return no notes and the UI explains why
- [x] Student Dashboard lists past lessons with links to Lesson Notes and the Quiz
- [x] Student takes a Quiz → switch to tutor → sees the Quiz Result (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `ticket/14-mock-lesson-notes-quiz-quiz-result`. New `DataSource` operations (AI mock): `getLessonNotes`, `getQuiz` (questions without correct answers, plus the result once taken), `submitQuizAnswers` (lesson's student only, graded at once against stored answers, taken once) and `getQuizResult` (null until taken). Others' lessons give `not-found`; new codes `quiz-answers-incomplete` and `quiz-already-taken`. Rules in `mock/lessonNotes.ts`, tests in `contract/lessonNotes.contract.ts`. A lesson without notes says why: `not-recorded` (from ticket 13's `Lesson.recorded`), `lesson-not-finished`, `lesson-not-held`, or `notes-not-available` (recorded, but the demo has no static notes, e.g. a lesson booked in the demo). `Seed`/`MockState` gained `lessonNotes`, `quizzes` and `quizResults`, state version 7. Demo seed: `demoLessonNotes.ts` adds four past lessons dated relative to now (three recorded with notes and a Quiz, one with a seeded Quiz Result; Kacper's lesson unrecorded). UI: routes `/lekcje/:id/notatki`, `/quiz` and `/wynik-quizu`; past lessons on both dashboards link to them (Quiz links only for recorded lessons). Known gap: pages use theme tokens but weren't checked by eye in a browser.
