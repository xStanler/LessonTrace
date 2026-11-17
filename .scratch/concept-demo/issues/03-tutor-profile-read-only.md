# 03: Tutor Profile (read-only)

**What to build:** A visitor can open a public Tutor Profile showing photo, name, bio, Offerings (Subject, Levels, hourly rate, allowed lengths), Certificates (name, issuer, year, plus a "show certificate" button that reveals the file), Reviews with Rating, the Late Cancellation count, and a weekly calendar of Availability showing free/booked slots without revealing who booked. Search can now also sort by Rating.

**Blocked by:** 02

**Status:** resolved

- [x] The profile operation returns all fields above, with Rating = average Review stars (contract tests)
- [x] The weekly calendar operation returns free/booked slots for a given week from Availability windows and scheduled lessons, with no student identity (contract tests)
- [x] The calendar can be paged week by week within 8 weeks from today
- [x] Search sorts by Rating, with tutors without Reviews last (contract test)
- [x] Seed includes Reviews and Certificates (with a placeholder file) for seeded tutors
- [x] Search result → Tutor Profile journey works (app test)
- [x] Mobile-first layout

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `ticket/03-tutor-profile-read-only`. New `DataSource` operations `getTutorProfile` (Offerings with catalogue names, Certificates, Reviews newest first with author name, Rating = average stars, Late Cancellation count = lessons the tutor late-cancelled) and `getTutorCalendarWeek` (free time = Availability minus scheduled lessons, clipped to now (15-minute grid) and the 8-week horizon; booked = lessons, no student identity; current week to the week 8 weeks out, else `outside-booking-window`). Search results carry `rating` and `reviewCount`; sort `rating-desc` (URL `sort=ocena`) puts tutors without Reviews last. `Seed` gained optional `certificates`, `reviews` and `lessons`, `MockState` the same (version 3); minimal `Lesson` type in `domain/lessons.ts`. Demo extras live in `demoSeedProfiles.ts`: placeholder SVG certificate files, six reviewer students (`student-<slug>`), and lessons dated relative to now. Local-time helpers are in `data-source/localTime.ts`. Known gaps: pages use theme tokens (amber stars have `dark:` variants) but weren't checked by eye in a browser; the reviewer students will show up in ticket 04's "log in as…" picker unless it filters them.

