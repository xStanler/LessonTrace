# Spec: LessonTrace concept demo (find a tutor → Tutor Profile → booking)

Status: ready-for-agent

## Problem Statement

LessonTrace is meant to become a platform for online tutoring: students find a tutor, book lessons, take them live inside LessonTrace, and afterwards receive AI-generated Lesson Notes and a Quiz so they can focus on the lesson instead of taking notes. Today the repo is an empty React + Vite scaffold, and nobody can see or try the concept.

Before investing in a backend, video and AI, the founder needs a convincing, clickable demo of the marketplace half of the product. A student should be able to discover a tutor, understand what they teach and for how much, and book. A tutor should be able to set up a profile, publish their Availability and manage the requests that come in. The demo also has to hint at the AI part (notes and quizzes), since that is the product's main selling point.

## Solution

A frontend-only, Polish-language, responsive web app (per ADR 0001) that implements the real discovery and booking rules against a mock data layer persisted in the browser:

- A **landing page** explains the concept and offers a Subject/Level search box.
- A **find-a-tutor page** lists tutors, filters them by Subject, Level and price, and sorts by price or Rating.
- A **Tutor Profile** shows bio, photo, Offerings, Certificates (with a "show certificate" reveal), Reviews and Rating, the tutor's public Late Cancellation count, and a weekly calendar of Availability showing free/booked slots without revealing who booked them.
- **Booking**: the student picks an Offering, Level, length and slot, chooses a one-time lesson or a Lesson Series, and sends a Lesson Request. The tutor approves it, declines it or sends a Counter-proposal.
- **After booking**: Reschedule Proposals, cancellations (including Late Cancellation rules), No-show marking and Reviews.
- **Tutor Dashboard** and **Student Dashboard** with schedules, requests, an in-app notification list, and (for the student) past Lesson Notes and Quizzes.
- **Sign-up** with name, e-mail and password (plus role choice and Recording Consent, then tutor onboarding into a profile), **log-in with e-mail and password**, a password change in Settings, and one-click **demo accounts** to switch between seeded demo users, plus a **"reset demo data"** button. Accounts live in the browser (ADR 0002).
- **Static mock** Lesson Notes, a Quiz and a Quiz Result on a few past lessons, and a **placeholder lesson room** behind a "Join lesson" button.

## User Stories

### Landing and discovery

1. As a visitor, I want a landing page that explains what LessonTrace is, so that I understand the value (find a tutor, learn live, get AI notes and quizzes) before searching.
2. As a visitor, I want a Subject and Level search box on the landing page, so that I can jump straight to relevant tutors.
3. As a visitor, I want to browse tutors without an account, so that I can judge the platform before signing up.
4. As a visitor, I want to filter tutors by Subject, so that I only see people who teach what I need.
5. As a visitor, I want to filter tutors by Level (Szkoła podstawowa, Egzamin ósmoklasisty (E8), Liceum, Matura, Studia, Olimpiada / Konkursy, Inne), so that I find tutors for my stage of education.
6. As a visitor, I want to filter tutors by price range, so that I only see tutors I can afford.
7. As a visitor, I want to sort results by price, so that I can find the cheapest or most premium tutors.
8. As a visitor, I want to sort results by Rating, so that I can find the best-reviewed tutors.
9. As a visitor, I want each search result to show the tutor's photo, name, Subjects, price from the matching Offering and Rating, so that I can compare tutors at a glance.
10. As a visitor, I want a clear empty state when no tutor matches my filters, so that I know to loosen them.
11. As a visitor, I want the filters reflected in the URL, so that I can share or bookmark a search.
12. As a visitor on a phone, I want find-a-tutor, the Tutor Profile and booking to work well on a small screen, so that I can search on the go.

### Tutor Profile

13. As a visitor, I want to open a Tutor Profile from a search result, so that I can learn more about the tutor.
14. As a visitor, I want to see the tutor's photo, name and bio, so that I get a sense of who they are.
15. As a visitor, I want to see each of the tutor's Offerings (Subject, Levels, hourly rate, allowed lengths), so that I know exactly what they teach and at what price.
16. As a visitor, I want to see the tutor's Certificates as name, issuer and year, so that I can judge their qualifications.
17. As a visitor, I want a "show certificate" button that reveals the certificate file, so that I can check it without cluttering the page.
18. As a visitor, I want to see the tutor's Rating and Reviews, so that I can learn from other students' experience.
19. As a visitor, I want to see the tutor's Late Cancellation count, so that I can judge their reliability.
20. As a visitor, I want a weekly calendar showing which slots are free or booked, so that I can pick a time that works.
21. As a visitor, I want the calendar to hide who booked a slot, so that other students' privacy is respected.
22. As a visitor, I want to move the calendar between weeks within the booking horizon, so that I can plan ahead.

### Accounts, sign-up and consent

23. As a visitor, I want to be asked to sign up or log in when I try to book, so that bookings are tied to an account.
24. As a new user, I want to choose whether I sign up as a Tutor or a Student, so that I get the right experience.
25. As a new user, I want to give Recording Consent during sign-up, so that my lessons can produce Lesson Notes and Quizzes.
26. As a new user, I want to be able to sign up without giving Recording Consent, so that I can still use the platform.
27. As a user, I want to change my Recording Consent in my settings at any time, so that I stay in control of my data.
28. As a user, I want it made clear that withdrawing Recording Consent does not change the lesson price, so that there are no surprises.
29. As a new tutor, I want sign-up to continue straight into filling in my profile, so that I can start receiving requests quickly.
30. As a new tutor, I want to see which profile items are still missing (photo, bio, an Offering, an Availability window), so that I know what stops me appearing in search.
31. As a new tutor, I want to appear in search as soon as my profile is complete, so that students can find me.
32. As a demo viewer, I want a "log in as…" picker listing the seeded tutors and students, so that I can act as either side.
33. As a demo viewer, I want to switch between users quickly, so that I can request a lesson as a student and approve it as the tutor.
34. As a demo viewer, I want my changes to survive a page reload, so that I can show a flow across several steps.
35. As a demo viewer, I want a "reset demo data" button, so that I can start a demo from a clean state.
36. As a user, I want to log out, so that someone else can use the demo.

### Booking: Lesson Requests

37. As a student, I want to choose which of the tutor's Offerings and Levels I'm booking, so that the tutor knows what to prepare.
38. As a student, I want to choose a lesson length out of the ones the Offering allows (from 45/60/90/120 min), so that the lesson fits my needs.
39. As a student, I want to see the price for my chosen length (the Offering's hourly rate scaled to the length), so that I know what I'll pay off-platform.
40. As a student, I want to pick a start time on a 15-minute grid inside the tutor's Availability, so that I propose a time the tutor actually offers.
41. As a student, I want slots that would overlap a scheduled lesson to be unavailable, so that I don't request impossible times.
42. As a student, I want slots that only have other pending Lesson Requests to still be requestable, so that I get a fair chance at popular times.
43. As a student, I want to be prevented from requesting a lesson less than 3 days ahead, so that the tutor has time to respond.
44. As a student, I want to be prevented from requesting a one-time lesson more than 8 weeks ahead, so that schedules stay realistic.
45. As a student, I want to request a Lesson Series (weekly, same day and time) with either an end date or "until cancelled", so that I can set up regular lessons.
46. As a student, I want a Lesson Series to have to start within 8 weeks, so that the rule matches one-time lessons.
47. As a student, I want to add an optional message to my Lesson Request, so that I can tell the tutor what I need help with.
48. As a student, I want to be warned at booking time when either side has withdrawn Recording Consent, so that I know there will be no Lesson Notes or Quiz.
49. As a student, I want to withdraw a pending Lesson Request, so that I can change my mind before the tutor answers.
50. As a student, I want to see my pending Lesson Requests and their status, so that I know what's waiting.
51. As a tutor, I want to see incoming Lesson Requests with the student, Offering, Level, length, time(s) and message, so that I can decide.
52. As a tutor, I want to see several competing requests for the same slot, so that I can choose the student, like in real life.
53. As a tutor, I want to approve a Lesson Request, so that the Booking is created and the lesson appears in both schedules.
54. As a student whose request lost to a competing one, I want it to be declined automatically with a notification, so that I can pick another slot.
55. As a tutor, I want to decline a Lesson Request with an optional message, so that the student knows it isn't happening.
56. As a tutor, I want to answer a Lesson Request with a Counter-proposal (an alternative slot plus an optional message), so that we can find a time that works.
57. As a student, I want to accept a Counter-proposal with one click, so that the lesson is booked at the new time.
58. As a student, I want to decline a Counter-proposal, so that the tutor is told and can approve or decline my original time.
59. As a tutor, after a student declines my Counter-proposal, I want to approve or decline their original time, so that the request reaches an outcome.
60. As a student, I want a Lesson Request to expire if the tutor doesn't answer within 48 h (or 2 days before the lesson, whichever comes first), so that I'm not left waiting.
61. As a tutor approving a Lesson Series, I want to see the dates that clash with my existing lessons, so that I can approve the series without those dates.
62. As a tutor or student, I want to reschedule a skipped (clashing) series date by mutual agreement, so that the week isn't simply lost.

### After booking: rescheduling, cancelling, No-shows

63. As a tutor or student, I want to send a Reschedule Proposal for any scheduled lesson, so that we can move it when plans change.
64. As the other side, I want to accept or decline a Reschedule Proposal, so that the lesson only moves if I agree.
65. As a tutor or student, I want an accepted reschedule never to count as a Late Cancellation, so that agreed changes aren't penalised.
66. As a student, I want to cancel a single lesson freely more than 2 days before it starts, so that I can adjust my plans.
67. As a student, I want to request a Late Cancellation inside the 2-day window, which the tutor approves or declines, so that the tutor's lost time is respected.
68. As a student, I want the lesson to stay scheduled if my late-cancellation request is declined, so that the outcome is clear.
69. As a tutor, I want to cancel a lesson even inside the 2-day window, so that I can handle emergencies.
70. As a visitor, I want a tutor's Late Cancellations to count towards the number on their profile, so that reliability is transparent.
71. As a tutor or student, I want to cancel one lesson of a Lesson Series without ending the series, so that one bad week doesn't end the arrangement.
72. As a tutor or student, I want to cancel a whole Lesson Series, so that all its future lessons are removed.
73. As a tutor, I want to mark a lesson as a No-show if the student hasn't joined within 15 minutes of the start, so that missed lessons are recorded.
74. As a student, I want to see No-shows on my own lessons, so that I know what the tutor recorded.

### Reviews

75. As a student, I want to leave a Review (1–5 stars, optional text) once a Booking is complete, so that I can share my experience.
76. As a student with a single-lesson Booking, I want to be able to review after that lesson is completed, so that I don't have to wait.
77. As a student with a Lesson Series, I want to be able to review after 5 completed lessons or when the series is cancelled, whichever comes first, so that long or open-ended series don't block me.
78. As a student, I want one Review per tutor that I can edit later, so that my opinion stays current.
79. As a tutor, I want my Rating to be the average of my Reviews' stars, so that it reflects all students fairly.

### Dashboards and notifications

80. As a tutor, I want a Tutor Dashboard where I edit my photo, bio, Offerings and Certificates, so that my Tutor Profile stays accurate.
81. As a tutor, I want to create several Offerings (e.g. Matematyka · Liceum at one rate, Matematyka · Studia at another), so that harder Levels can cost more.
82. As a tutor, I want to choose which lengths each Offering allows, so that I only teach formats that suit the subject.
83. As a tutor, I want to edit my weekly Availability windows, so that students can only request times I'm willing to teach.
84. As a tutor, I want to see my lesson schedule, so that I know what's coming up.
85. As a tutor, I want to see incoming requests (Lesson Requests, Counter-proposal answers, Reschedule Proposals, late-cancellation requests) in one place, so that nothing gets missed.
86. As a student, I want a Student Dashboard with my lesson schedule, pending requests and Lesson Series, so that I can manage my learning.
87. As a student, I want to see past lessons with their Lesson Notes, so that I can revise.
88. As a user, I want an in-app notification list (bell) for every event that concerns me (new request, approval, decline, auto-decline, Counter-proposal, expiry, reschedule, cancellation, No-show), so that I stay up to date.
89. As a user, I want to see which notifications are unread, so that I notice new ones.
90. As a user, I want the messages attached to a request to be visible next to it, so that the context of a decision is kept.

### AI hints (mock) and the lesson room placeholder

91. As a student, I want to read the Lesson Notes for a past lesson, so that I see how LessonTrace replaces my own note-taking.
92. As a student, I want to take the Quiz for a past lesson and have it graded automatically, so that I see how it checks my understanding.
93. As a tutor, I want to see a student's Quiz Result (each question, the student's answer, whether it was right), so that I know what to revisit.
94. As a tutor or student, I want to read the same Lesson Notes, so that we share one record of the lesson.
95. As a tutor or student, I want a "Join lesson" button on an upcoming lesson that opens a placeholder lesson room, so that the demo shows where the live lesson will happen.
96. As a tutor or student, I want to be warned before the lesson starts when it won't be recorded (either side has no Recording Consent), so that nobody expects Lesson Notes.
97. As a user, I want past lessons without Recording Consent to show "no notes for this lesson", so that their absence is explained.

### Appearance

98. As a visitor, I want the app to follow my device's light or dark setting by default, so that it's comfortable to read the way I'm used to.
99. As a visitor, I want a switch in the header to choose light, dark or my system setting, so that I can override the default.
100. As a visitor, I want my theme choice remembered after a reload, so that I don't have to pick it again.
101. As a visitor, I want every page to be readable and look deliberate in both light and dark mode, so that neither mode feels like an afterthought.

## Implementation Decisions

### Architecture (ADR 0001)

- Frontend-only. All reading and writing goes through a single **`DataSource`** interface; the only implementation for now is a **local mock**, backed by an in-memory store with a pluggable persistence adapter (localStorage in the app, plain memory in tests). When the real backend arrives, only the `DataSource` implementation changes.
- **All business rules live behind the `DataSource`**, not in components. Components ask and display; they never decide whether something is allowed.
- `DataSource` operations are **asynchronous** (Promise-based) even though the mock is synchronous, so a network-backed implementation fits the same interface.
- Rule violations are reported as **typed domain errors** (e.g. slot unavailable, outside the booking window, not eligible to review, not allowed for this role), which the UI turns into Polish messages.
- The mock receives a **clock** dependency; the app uses the real clock and tests use a controllable fake clock. Time-based transitions (request expiry, lessons becoming completed, the No-show window opening) are worked out from the clock whenever data is read. There are no background timers.
- The current user ("session") is held in React context. Sign-up creates a local user and account (e-mail plus a salted password hash, ADR 0002); login checks the e-mail and password, and the demo accounts on the log-in page skip the password. No global state library; React's built-in tools only.

### Stack

- React 19 + Vite + TypeScript (existing scaffold, React Compiler stays on), **React Router** for pages, **Tailwind CSS** + **shadcn/ui** for UI, **Vitest** + **Testing Library** for tests.
- UI text is **Polish only**, with no i18n framework.
- **Responsive**: mobile-first for landing, find-a-tutor, Tutor Profile and booking; dashboards usable on mobile.
- **Light and dark mode**: every page supports both. The default follows the system setting (`prefers-color-scheme`), and a header switch offers Jasny / Ciemny / Systemowy (light / dark / system). The choice is a per-browser display preference kept in localStorage, **not** demo data: it lives outside the `DataSource`, and "reset demo data" leaves it alone. The theme is applied as the `.dark` class on `<html>` before first paint, so pages don't flash. **Every slice must use the shadcn/ui theme tokens** (`bg-background`, `text-muted-foreground`, `bg-primary`…) rather than fixed colours. Any fixed palette colour (e.g. `emerald-100`) needs a matching `dark:` variant. Each slice's acceptance includes checking its pages in both modes.
- All times are stored as ISO timestamps; display and grid calculations use **Europe/Warsaw**, which is a single configurable constant rather than an assumption spread through the code.
- The scaffold's leftover template assets, styles and README content are replaced.

### Domain model (the shapes behind the `DataSource`)

- **User**: id, name, photo, a *set of roles* (only one is chosen at sign-up in v1, but the model allows a user to be both Tutor and Student later), Recording Consent (boolean, editable).
- **Tutor data**: bio, an **approved** flag (stored; vetting switched off in v1, so it doesn't affect search yet), Offerings, Certificates, Availability windows, and derived values: profile completeness, Rating, Late Cancellation count.
- **Profile completeness**: photo + bio + at least one Offering + at least one Availability window. Only complete tutors appear in search.
- **Offering**: one Subject, one or more Levels, an hourly rate (PLN), and a non-empty subset of lengths {45, 60, 90, 120}. **Price of a lesson = hourly rate × length / 60.**
- **Subject** and **Level** come from fixed curated lists in the code. Levels: Szkoła podstawowa, Egzamin ósmoklasisty (E8), Liceum, Matura, Studia, Olimpiada / Konkursy, Inne.
- **Certificate**: name, issuer, year, optional file (an image or document reference; for seeded data, a bundled placeholder image).
- **Availability**: recurring weekly windows (weekday + start time + end time).
- **Lesson Request**: student, tutor, Offering, Level, length, either one start time or a series pattern (weekday + time + first date + optional end date), optional message, status, attached messages, and an expiry time.
- **Lesson Request lifecycle**: `pending` → `approved` | `declined` | `countered` | `withdrawn` | `expired`. From `countered`: student accepts → `approved` at the Counter-proposal's slot; student declines → `counter-declined`, after which the tutor approves the original time (`approved`) or declines (`declined`). Approving a request **auto-declines** every other pending request that overlaps the now-taken time(s), notifying those students.
- **Expiry** = the earlier of (creation + 48 h) and (first lesson start − 2 days). Requests must be made **at least 3 days** before the (first) lesson. One-time lessons must start **within 8 weeks**; a Lesson Series must *start* within 8 weeks.
- **Slot validity**: the start time sits on a **15-minute grid**, the whole lesson fits inside one Availability window, and it doesn't overlap the tutor's scheduled lessons. Pending requests never block a slot.
- **Booking**: created when a request is approved. It is either a single Lesson or a **Lesson Series** (weekly, end date or until cancelled). Approving a series request returns the clashing dates; the tutor approves with those dates **skipped**. A skipped date can later be filled with a Reschedule Proposal.
- **Lesson**: the scheduled occurrence: tutor, student, Offering, Level, start, length, price, status (`scheduled` | `completed` | `cancelled` | `late-cancelled` | `no-show`), and whether it will be/was recorded (true only if both sides have Recording Consent). A scheduled lesson becomes `completed` once its end time has passed, unless it was marked otherwise.
- **Reschedule Proposal**: either side proposes a new start for a scheduled lesson, and the other side accepts (the lesson moves) or declines (the original stays). An accepted reschedule never counts as a Late Cancellation.
- **Cancellation**: more than 2 days before the start, either side can cancel immediately. Inside 2 days, the **tutor** can cancel immediately (status `late-cancelled`, counted publicly on their Tutor Profile), while a **student** sends a late-cancellation request the tutor approves (lesson → `late-cancelled`, *not* counted against the tutor) or declines (the lesson stays `scheduled`). Cancelling a series lesson affects only that lesson; cancelling the series removes all its future lessons.
- **No-show**: the tutor can mark a lesson as a No-show from 15 minutes after its start. Visible to that tutor and student only.
- **Review**: one per student–tutor pair, editable: 1–5 stars and optional text. The student is eligible once they have a completed Booking with that tutor: a single lesson that is `completed`, or a Lesson Series with 5 completed lessons or that has been cancelled (if at least one of its lessons was completed). No tutor replies. **Rating** = average stars. Tutors without Reviews sort last when sorting by Rating.
- **Notification**: recipient, type, reference to the related request/lesson, created time, read flag. Created by the `DataSource` as part of the operations above.
- **Messages** exist only attached to a Lesson Request, Counter-proposal, Reschedule Proposal or late-cancellation request. There is no general chat.
- **Lesson Notes, Quiz, Quiz Result**: static mock content attached to a few seeded past lessons. Quiz questions are multiple choice and grading is automatic (compared with the stored correct answer). Submitting a Quiz stores a Quiz Result that the tutor can view.

### `DataSource` interface (operation groups, Polish UI on top)

- **Catalogue**: list Subjects and Levels.
- **Search**: search tutors by Subject, Level, price range and sort (price / Rating); get a Tutor Profile (including Rating, Reviews, Certificates, Late Cancellation count); get a week of free/booked calendar slots for a tutor.
- **Session/accounts**: list demo accounts, log in with e-mail and password, log in as a demo user, sign up (name, e-mail, password, role, Recording Consent), get own e-mail, change password, update Recording Consent, reset demo data.
- **Tutor profile management**: update photo/bio, create/update/delete Offerings, Certificates and Availability windows, get profile completeness.
- **Requests**: create a Lesson Request (one-time or series), withdraw, approve (with skipped dates for series), decline, send a Counter-proposal, accept/decline a Counter-proposal, list requests for the current user.
- **Lessons**: list a user's lessons (upcoming/past), cancel a lesson, request a Late Cancellation, answer a late-cancellation request, cancel a series, send/answer a Reschedule Proposal, mark a No-show.
- **Reviews**: check eligibility, create/update a Review.
- **Notifications**: list, mark as read.
- **AI mock**: get Lesson Notes for a lesson, get a Quiz, submit Quiz answers, get a Quiz Result.

Each operation checks who is acting (the current session user and their role) and rejects anything the actor isn't allowed to do.

### Seed data

- 12–15 tutors across 5–6 Subjects and all Levels, with Polish names, varied rates, several Offerings, Certificates and Reviews each; 2–3 demo students with past and upcoming lessons, pending requests, a Lesson Series, and mock Lesson Notes, Quizzes and Quiz Results.
- Seed dates are generated **relative to the current clock** (e.g. "last Tuesday", "in 5 days"), so the demo always looks current; "reset demo data" regenerates them.
- At least one seeded user without Recording Consent, to show the warnings.

### Pages (routes)

Landing; Find a tutor; Tutor Profile (with the booking flow); Log in as…; Sign up (role + Recording Consent → tutor onboarding); Tutor Dashboard (profile & Offerings & Certificates editor, Availability editor, requests, schedule); Student Dashboard (schedule, requests, series, past lessons with Lesson Notes and Quizzes, Reviews); Lesson Notes view; Quiz view (student) and Quiz Result view (tutor); placeholder lesson room; Settings (Recording Consent); notification list in the header for logged-in users.

## Testing Decisions

- **A good test checks behaviour the outside world can see**, through a public seam, and survives refactoring: it never imports internal helpers, inspects store internals or asserts on component structure. Tests use the glossary vocabulary in their names.
- **Seam 1 (main): the `DataSource` interface.** A behaviour suite drives the mock `DataSource` with in-memory persistence, a controllable fake clock and small explicit fixtures (not the full demo seed). It covers every rule above: search filters/sort and profile completeness; slot validity (grid, Availability, overlaps, pending requests not blocking); minimum notice and horizon; the whole Lesson Request lifecycle including Counter-proposals, counter-declined, auto-decline of competing requests and expiry by advancing the clock; series approval with clashing dates skipped; Reschedule Proposals; cancellation and Late Cancellation for each side; No-show timing; Review eligibility (single lesson, 5-lesson series, cancelled series) and Rating; notifications created per event; Recording Consent effects; role permissions. **This suite is written as a contract suite**: it takes a `DataSource` factory, so the future backend implementation must pass the same tests.
- **Seam 2 (thin): the rendered app.** Testing Library renders the full app (router included) over a seeded in-memory `DataSource` and fake clock, and covers a handful of key journeys: landing search → filtered results → Tutor Profile; a student sending a Lesson Request; switching to the tutor and approving it, so it appears in both schedules; sign-up with consent → tutor onboarding → tutor appears in search once complete; taking a mock Quiz and the tutor seeing the Quiz Result. Assertions are about what's on screen and what the user can do, not about rules (Seam 1 covers those).
- No separate tests for individual components, hooks or utilities.
- **Prior art**: none. The repo has no tests yet; Vitest + Testing Library are set up as part of this work, and the first contract tests become the pattern.

## Out of Scope

- A real backend, database, server-side authentication or hosting (replaced by the mock `DataSource`, per ADR 0001; accounts are checked in the browser, per ADR 0002), and anything that sends e-mail: address verification and password reset links.
- The live lesson itself: video, choosing a video provider, the 15-minute join rule *enforced by the room*, and extending a lesson with tutor approval when they're free.
- The real AI pipeline: recording, transcription, generating Lesson Notes and Quizzes, AI grading of open answers.
- Payments through the platform (payment happens off-platform; prices are informational).
- Tutor vetting (the approved flag exists but isn't enforced), verified-certificate badges.
- Filtering by availability (a calendar filter on search), text search.
- General tutor↔student chat, email/push notifications.
- Group lessons, users who are both Tutor and Student at once (model allows it, UI doesn't), time zones other than Europe/Warsaw, languages other than Polish (i18n).
- Tutor replies to Reviews, public No-show statistics.

## Further Notes

- These defaults weren't explicitly settled during grilling and were filled in for completeness. Revisit them if they feel wrong:
  - A student can **withdraw** a pending Lesson Request.
  - A tutor's **Counter-proposal** and a **Reschedule Proposal** may pick any slot that doesn't clash with the tutor's scheduled lessons; slots chosen by the student must also fall inside Availability. Minimum notice doesn't apply to Reschedule Proposals.
  - A pending Reschedule Proposal or late-cancellation request **lapses** when the lesson starts, and the lesson then stays as it was.
  - An approved student late-cancellation doesn't count towards the tutor's public Late Cancellation count.
  - A Counter-proposal resets the request's expiry so the student also has 48 h (capped at 2 days before the proposed lesson).
- The glossary (`GLOSSARY.md`) is the vocabulary for code names, UI concepts and tests. The UI shows the Polish equivalents.
- After this milestone, the live lesson, video provider and AI pipeline are good candidates for `/wayfinder`: they still have real unknowns (vendor and cost of video, transcription quality for Polish, GDPR handling of recordings).
