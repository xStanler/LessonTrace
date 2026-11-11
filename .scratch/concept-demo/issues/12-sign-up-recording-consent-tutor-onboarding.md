# 12: Sign-up, Recording Consent, tutor onboarding

**What to build:** A visitor can sign up (mock: creates a local user) choosing Tutor or Student and giving or refusing Recording Consent, with a note that withdrawing doesn't change price. Any user can change Recording Consent in settings. A new tutor continues into the Tutor Dashboard, where they edit photo, bio, Offerings (Subject, Levels, hourly rate, allowed lengths), Certificates (name, issuer, year, optional file) and Availability windows, guided by a completeness checklist. They appear in search once complete. Seeded tutors can edit their profiles the same way.

**Blocked by:** 03, 04

**Status:** ready-for-agent

- [ ] Sign-up with role and Recording Consent creates a logged-in user (contract test)
- [ ] Recording Consent can be changed at any time (contract test)
- [ ] Offering, Certificate and Availability create/update/delete, with validation (non-empty Levels and lengths, positive rate, valid windows) (contract tests)
- [ ] Profile completeness reports the missing items; a complete tutor appears in search (contract tests)
- [ ] Sign up as tutor → complete the profile → appears in find-a-tutor (app test)
- [ ] Dashboard editors usable on mobile

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
