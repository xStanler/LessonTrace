# 12: Sign-up, Recording Consent, tutor onboarding

**What to build:** A visitor can sign up (mock: creates a local user) choosing Tutor or Student and giving or refusing Recording Consent, with a note that withdrawing doesn't change price. Any user can change Recording Consent in settings. A new tutor continues into the Tutor Dashboard, where they edit photo, bio, Offerings (Subject, Levels, hourly rate, allowed lengths), Certificates (name, issuer, year, optional file) and Availability windows, guided by a completeness checklist. They appear in search once complete. Seeded tutors can edit their profiles the same way.

**Blocked by:** 03, 04

**Status:** resolved

- [x] Sign-up with role and Recording Consent creates a logged-in user (contract test)
- [x] Recording Consent can be changed at any time (contract test)
- [x] Offering, Certificate and Availability create/update/delete, with validation (non-empty Levels and lengths, positive rate, valid windows) (contract tests)
- [x] Profile completeness reports the missing items; a complete tutor appears in search (contract tests)
- [x] Sign up as tutor → complete the profile → appears in find-a-tutor (app test)
- [x] Dashboard editors usable on mobile

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- 2026-11-17: Implemented on `ticket/12-sign-up-recording-consent-tutor-onboarding`.
  - **DataSource:** gained `signUp`, `updateRecordingConsent` (any logged-in user), `getOwnTutorProfile` and `updateTutorProfileDetails` (photo/bio). It also gained create/update/delete for Offerings, Certificates and Availability windows.
  - **Modules and tests:** the mock code is in `mock/accounts.ts` and `mock/tutorProfile.ts`. The contract tests are in `accounts.contract.ts` and `tutorProfileManagement.contract.ts`.
  - **Validation codes:** `name-required`, `not-in-catalogue`, `offering-needs-level`, `offering-needs-length`, `invalid-lesson-length`, `hourly-rate-not-positive`, `certificate-needs-name`, `certificate-needs-issuer`, `invalid-certificate-year`, `invalid-availability-window`, `availability-windows-overlap` and `file-too-large`.
    - Availability windows that touch are allowed.
    - Uploads are kept as data URIs, capped at 1M characters.
  - **Polish messages** for the new codes were added to `src/app/domainErrorMessages.ts` (from ticket 05).
  - **Sign-up:** adds the user to `demoUserIds`, logs them in and sends a welcome Notification. New tutors get an empty, unapproved profile.
  - **State:** the state shape didn't change, so the version stays the same.
  - **UI:**
    - `/rejestracja`: role choice and Recording Consent, with the note that withdrawing consent doesn't change the price.
    - `/ustawienia`: Recording Consent, opened from the account menu (Ustawienia).
    - `/panel/korepetytor/profil`: the editors with the completeness checklist. The editor is a sub-page of the Tutor Dashboard. A new tutor lands there after sign-up, and the dashboard's profile card links to it.
  - **Known gaps:**
    - Deleting an Offering or an Availability window doesn't check existing lessons or requests.
    - Certificate files are images only.
    - Pages use theme tokens throughout but weren't checked by eye in a browser.
