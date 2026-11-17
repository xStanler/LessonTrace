# 16: Light and dark mode

**What to build:** Light and dark mode across the app (spec user stories 98–101 and "Light and dark mode" under Implementation Decisions). Add a brand dark theme to the existing shadcn/ui tokens in `src/index.css`. Today `.dark` is shadcn's grey default, so give it a primary and ring that match the light brand emerald, using the favicon's colours. A header switch offers Jasny / Ciemny / Systemowy. "Systemowy" is the default and follows `prefers-color-scheme`, including live changes. The choice persists in localStorage, outside the `DataSource`. A tiny inline script in `index.html` applies the `.dark` class before React renders, so the page doesn't flash. Bring the pages from ticket 01 (landing, find-a-tutor placeholder, layout) into line: their fixed `emerald-*` colours get `dark:` variants or become tokens.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] With no saved choice, the app follows the system setting and updates when it changes
- [ ] The header switch sets light, dark or system; the choice survives a reload (app test: pick Ciemny → `<html>` is dark → re-render over the same storage → still dark)
- [ ] No flash of the wrong theme on load
- [ ] "Reset demo data" (once it exists) does not reset the theme
- [ ] The landing page, find-a-tutor placeholder, header and footer are readable in both modes, with text contrast of at least WCAG AA
- [ ] The brand primary works in both modes (white text on the light primary, readable text on the dark primary)

From here on, every slice's pages must work in both modes (see spec). Tickets 02–15 inherit that rule through the spec rather than repeating it.

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.
