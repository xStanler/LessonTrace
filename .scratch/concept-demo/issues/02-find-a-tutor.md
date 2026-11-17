# 02: Find a tutor

**What to build:** A visitor (no account) can search tutors by Subject, Level and price range and sort by price. Results come from seeded tutors with Offerings, and only tutors whose profile is complete (photo, bio, at least one Offering, at least one Availability window) appear. Tutors carry an approved flag that is stored but not yet enforced.

**Blocked by:** 01

**Status:** resolved

- [x] The search operation filters by Subject, Level and price range (using the matching Offering's hourly rate) and sorts by price (contract tests)
- [x] Incomplete tutors never appear in search, and the approved flag doesn't affect results while vetting is off (contract tests)
- [x] Seed includes several tutors with multiple Offerings (one Subject, one or more Levels, an hourly rate, allowed lengths from 45/60/90/120), plus at least one incomplete tutor
- [x] Result cards show photo, name, Subjects, price and a link to the Tutor Profile
- [x] Filters live in the URL; arriving from the landing page applies them (app test)
- [x] A clear empty state when nothing matches
- [x] Mobile-first layout

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `ticket/02-find-a-tutor`. `searchTutors` filters by Subject, Level and price range on the matching Offering and sorts by its rate; incomplete tutors are excluded and `approved` is stored but ignored. Established the `Seed` type (`src/data-source/seed.ts`), `seed` in `DataSourceDependencies`, contract `setUp({ seed, now })` with builders in `contract/fixtures.ts`, `createDemoSeed(now)` (13 complete + 2 incomplete tutors, initials-avatar data URIs) and `renderApp({ seed })`. Filters and sort live in the URL (`cenaOd`, `cenaDo`, `sort=cena-malejaco`; the default sort is left out). Card links go to `/korepetytorzy/:tutorId`, a placeholder until ticket 03. Pages use theme tokens only (no fixed palette colours); tests pass with ticket 16 merged, but neither mode was checked by eye in a browser. `createDemoSeed` doesn't read `now` yet.
