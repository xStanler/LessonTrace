# 08: Lesson Series

**What to build:** A student can request a weekly Lesson Series (same weekday and time) with an end date or "until cancelled", starting within 8 weeks. When approving, the tutor sees which dates clash with existing lessons and approves the series with those dates skipped. The series and its upcoming lessons appear in both dashboards.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] Series requests follow the same slot, notice and expiry rules, based on the first lesson (contract tests)
- [ ] A series must start within 8 weeks; the end date is optional (contract tests)
- [ ] Approval reports clashing dates and creates lessons only for non-clashing dates (contract test)
- [ ] Open-ended series produce lessons on a rolling basis without a fixed end (contract test)
- [ ] Competing-request auto-decline also applies to series slots (contract test)
- [ ] Student requests a series → tutor approves with a clash skipped → series visible in both dashboards (app test)

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
