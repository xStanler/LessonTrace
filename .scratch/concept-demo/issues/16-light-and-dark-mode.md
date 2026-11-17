# 16: Light and dark mode

**What to build:** Light and dark mode across the app (spec user stories 98–101 and "Light and dark mode" under Implementation Decisions). Add a brand dark theme to the existing shadcn/ui tokens in `src/index.css`. Today `.dark` is shadcn's grey default, so give it a primary and ring that match the light brand emerald, using the favicon's colours. A header switch offers Jasny / Ciemny / Systemowy. "Systemowy" is the default and follows `prefers-color-scheme`, including live changes. The choice persists in localStorage, outside the `DataSource`. A tiny inline script in `index.html` applies the `.dark` class before React renders, so the page doesn't flash. Bring the pages from ticket 01 (landing, find-a-tutor placeholder, layout) into line: their fixed `emerald-*` colours get `dark:` variants or become tokens.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] With no saved choice, the app follows the system setting and updates when it changes
- [x] The header switch sets light, dark or system; the choice survives a reload (app test: pick Ciemny → `<html>` is dark → re-render over the same storage → still dark)
- [x] No flash of the wrong theme on load
- [x] "Reset demo data" (once it exists) does not reset the theme
- [x] The landing page, find-a-tutor placeholder, header and footer are readable in both modes, with text contrast of at least WCAG AA
- [x] The brand primary works in both modes (white text on the light primary, readable text on the dark primary)

From here on, every slice's pages must work in both modes (see spec). Tickets 02–15 inherit that rule through the spec rather than repeating it.

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`. Architecture: `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`.

## Comments

- Implemented on `ticket/16-light-and-dark-mode`. Theme module in `src/app/theme.ts` (preference, localStorage key `lessontrace-theme`, separate from the DataSource's `lessontrace-demo`), `ThemeProvider.tsx` (follows `prefers-color-scheme` live via `useSyncExternalStore`) and `ThemeSwitch.tsx` (header radios Jasny / Ciemny / Systemowy). `App` now takes a `theme` environment (storage + matchMedia); `renderApp` injects in-memory storage and a controllable colour scheme (`prefersDark`, `colourScheme.setPrefersDark`, `themeStorage`). Journey tests in `src/test/journeys/theme.test.tsx`. Inline script in `index.html` applies `.dark` and `color-scheme` before first paint. Dark tokens use the favicon navy (#0D1526 / #171F33) with mint #4EDEA3 as primary and ring; light `--muted-foreground` darkened to oklch(0.51 0 0) so it passes AA on `bg-muted` and tinted surfaces. Landing colours are now tokens (`from-primary/10`, `bg-primary/10 text-primary`).
- Known gaps: contrast was checked by calculation, not in a browser; the no-flash script has no automated test (jsdom can't exercise it); reset-demo-data doesn't exist yet, but it can't touch the theme as the key lives outside the DataSource persistence.
