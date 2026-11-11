# 04: Log in as… and demo session

**What to build:** A demo viewer can pick a seeded Tutor or Student from a "log in as…" picker, switch users and log out. Data survives a page reload, and a "reset demo data" button restores the seed. Logged-in users see their (still empty) Tutor Dashboard or Student Dashboard and a notification bell with an unread count. Every `DataSource` operation knows the acting user and rejects actions the role isn't allowed.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Seed includes 2–3 demo students and the seeded tutors as selectable users
- [ ] Users are modelled with a set of roles (one chosen per user in v1)
- [ ] Notifications can be listed and marked read through the `DataSource` (contract tests)
- [ ] Role checks reject disallowed actions with a typed error (contract test)
- [ ] Reload keeps the session and data; reset regenerates the seed
- [ ] Log in as a student → Student Dashboard; switch to a tutor → Tutor Dashboard (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
