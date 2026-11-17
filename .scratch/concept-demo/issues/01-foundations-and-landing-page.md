# 01: Foundations and landing page

**What to build:** Set up the app so every later slice has a home: React Router, Tailwind CSS + shadcn/ui, Vitest + Testing Library, and the `DataSource` seam from ADR 0001. That means a mock implementation over an in-memory store with swappable persistence (localStorage in the app, memory in tests) and an injected clock (real in the app, controllable in tests). Typed domain errors. The fixed catalogue of Subjects and Levels, served through the `DataSource`. Replace the scaffold leftovers (template assets, styles, README) and build a Polish landing page explaining LessonTrace (find a tutor, live lessons, AI Lesson Notes and Quizzes), with a Subject/Level search box that leads to the find-a-tutor route (a placeholder page is enough here).

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] `npm run dev`, `npm run build`, `npm run lint` and the test command all work
- [x] A contract-test harness runs `DataSource` behaviour tests against a factory taking persistence + clock, so a future backend implementation can run the same suite
- [x] An app-render test harness renders the full app (router included) over an in-memory `DataSource` and fake clock
- [x] The catalogue operation returns the curated Subjects and the Levels: Szkoła podstawowa, Egzamin ósmoklasisty (E8), Liceum, Matura, Studia, Olimpiada / Konkursy, Inne (contract test)
- [x] Times are handled as ISO timestamps, with Europe/Warsaw as a single configurable constant
- [x] The landing page is in Polish, responsive (mobile-first), and its search box navigates to find-a-tutor with Subject/Level in the URL (app test)
- [x] Scaffold template content is gone

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `concept-demo`. All acceptance criteria met; `npm test` (5 tests), lint and build pass. Known gaps left for later tickets: the app harness has no seed/fixture parameter yet (ticket 02 needs one), and `DomainError` is defined but not yet thrown by any operation.
