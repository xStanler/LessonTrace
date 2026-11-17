# 04: Log in as… and demo session

**What to build:** A demo viewer can pick a seeded Tutor or Student from a "log in as…" picker, switch users and log out. Data survives a page reload, and a "reset demo data" button restores the seed. Logged-in users see their (still empty) Tutor Dashboard or Student Dashboard and a notification bell with an unread count. Every `DataSource` operation knows the acting user and rejects actions the role isn't allowed.

**Blocked by:** 01

**Status:** resolved

- [x] Seed includes 2–3 demo students and the seeded tutors as selectable users
- [x] Users are modelled with a set of roles (one chosen per user in v1)
- [x] Notifications can be listed and marked read through the `DataSource` (contract tests)
- [x] Role checks reject disallowed actions with a typed error (contract test)
- [x] Reload keeps the session and data; reset regenerates the seed
- [x] Log in as a student → Student Dashboard; switch to a tutor → Tutor Dashboard (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `ticket/04-log-in-as-and-demo-session`. DataSource gained `listDemoUsers`, `getSessionUser`, `logInAs`, `logOut`, `resetDemoData`, `listNotifications`, `markNotificationRead` and the tutor-only `getProfileCompleteness` (used as the role-checked operation; ticket 12 can build its checklist on it). The session user id lives in the mock's persisted state (version 4 after merging ticket 03), so a reload keeps it; `mock/actor.ts` has `requireSessionUser`/`requireRole` (`not-logged-in`, `not-allowed-for-role`) for later slices. `seed` may now be a function of now (`SeedSource`); `main.tsx` passes `createDemoSeed`, and reset rebuilds it from the clock and logs out. The theme is untouched by reset (app test). Seed adds 3 demo students (Kacper without Recording Consent) and one welcome Notification per persona (the only Notification type so far). `Seed.demoUserIds` names the picker's personas: every tutor plus those 3, not ticket 03's six Review authors. When it's left out, everyone is offered. Ticket 12 must add signed-up users to it so they show in the picker. UI: `/zaloguj` picker, `/panel/uczen` and `/panel/korepetytor` (empty sections), header bell and account menu, footer reset button. `renderApp` takes `persistence`; the contract `setUp` returns `reload()`. Reuses ticket 03's `student()` fixture. Uses theme tokens only; not checked by eye in a browser.
