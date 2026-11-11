# 03: Tutor Profile (read-only)

**What to build:** A visitor can open a public Tutor Profile showing photo, name, bio, Offerings (Subject, Levels, hourly rate, allowed lengths), Certificates (name, issuer, year, plus a "show certificate" button that reveals the file), Reviews with Rating, the Late Cancellation count, and a weekly calendar of Availability showing free/booked slots without revealing who booked. Search can now also sort by Rating.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The profile operation returns all fields above, with Rating = average Review stars (contract tests)
- [ ] The weekly calendar operation returns free/booked slots for a given week from Availability windows and scheduled lessons, with no student identity (contract tests)
- [ ] The calendar can be paged week by week within 8 weeks from today
- [ ] Search sorts by Rating, with tutors without Reviews last (contract test)
- [ ] Seed includes Reviews and Certificates (with a placeholder file) for seeded tutors
- [ ] Search result → Tutor Profile journey works (app test)
- [ ] Mobile-first layout

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
