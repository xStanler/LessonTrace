# 02: Find a tutor

**What to build:** A visitor (no account) can search tutors by Subject, Level and price range and sort by price. Results come from seeded tutors with Offerings, and only tutors whose profile is complete (photo, bio, at least one Offering, at least one Availability window) appear. Tutors carry an approved flag that is stored but not yet enforced.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] The search operation filters by Subject, Level and price range (using the matching Offering's hourly rate) and sorts by price (contract tests)
- [ ] Incomplete tutors never appear in search, and the approved flag doesn't affect results while vetting is off (contract tests)
- [ ] Seed includes several tutors with multiple Offerings (one Subject, one or more Levels, an hourly rate, allowed lengths from 45/60/90/120), plus at least one incomplete tutor
- [ ] Result cards show photo, name, Subjects, price and a link to the Tutor Profile
- [ ] Filters live in the URL; arriving from the landing page applies them (app test)
- [ ] A clear empty state when nothing matches
- [ ] Mobile-first layout

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
