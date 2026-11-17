# 15: Demo data and full walkthrough

**What to build:** Make the demo convincing end to end. Complete the seed: 12–15 tutors across 5–6 Subjects and all Levels, Polish names, varied rates, Offerings, Certificates and Reviews; 2–3 students with past and upcoming lessons, pending requests, a Lesson Series, Lesson Notes, Quizzes and Quiz Results. Everything is generated relative to the current date. Do a responsive and light/dark pass over every page and add app-level tests that run the main demo script.

**Blocked by:** 07, 10, 11, 13, 14, 16

**Status:** ready-for-agent

- [ ] Seed meets the volume and variety above and stays current relative to the clock
- [ ] Reset demo data reproduces it
- [ ] Every page checked at phone width with no horizontal scroll, and in both light and dark mode; dashboards usable on mobile
- [ ] An app test walks: landing → search → Tutor Profile → request → tutor Counter-proposal → accept → lesson in both schedules
- [ ] An app test walks: sign up as tutor → complete profile → appears in search
- [ ] No broken links or dead buttons left from earlier slices

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
