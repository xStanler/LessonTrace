# 05: Lesson Request: student side

**What to build:** A logged-in student on a Tutor Profile can request a one-time lesson. They choose an Offering and Level, a length from those the Offering allows (seeing the price = hourly rate × length / 60) and a start time on the calendar, and can add an optional message. A visitor who isn't logged in is sent to log in first. The student sees the pending Lesson Request in their Student Dashboard. The tutor gets a notification and sees the request (read-only for now) in their Tutor Dashboard.

**Blocked by:** 03, 04

**Status:** ready-for-agent

- [ ] Slot validity: start on a 15-minute grid, the whole lesson inside one Availability window, no overlap with the tutor's scheduled lessons; pending requests don't block slots (contract tests)
- [ ] Requests are rejected if less than 3 days ahead or more than 8 weeks ahead (contract tests, using the fake clock)
- [ ] Price is computed from the Offering and length (contract test)
- [ ] A new request is `pending` with an expiry stored (the earlier of creation + 48 h and lesson start − 2 days), and the tutor receives a notification (contract test)
- [ ] Booking a slot while logged out redirects to log in
- [ ] Student sends a request and sees it pending; the tutor sees it in their dashboard (app test)
- [ ] Mobile-first booking flow

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
