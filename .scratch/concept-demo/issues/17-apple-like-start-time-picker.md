# 17: Apple-like start time picker

**What to build:** Replace the booking form's start time grid (Tutor Profile → Zarezerwuj lekcję → Termin), which listed every free day of the week with up to ~30 square time buttons each, with an Apple-like picker. A week header with arrows, a strip of the week's seven days (the chosen day a filled circle that slides between days, a dot under days with free times, days without times disabled), then only the chosen day's start times:

- **Desktop** (`min-width: 640px`): times as rounded pills grouped Rano / Popołudnie / Wieczór; the selected pill's fill slides to the one clicked.
- **Phones**: an iOS-style scroll wheel of the day's times (snapping, rows tilt and fade from a centre band; tap a row or use ↑/↓). Turning the wheel only highlights a time; a "Wybierz HH:MM" button takes it, so scrolling never sends a visitor off to log in.

The booking rules don't change: the times come from `getRequestableStarts` as before.

**Blocked by:** None

**Status:** resolved

- [x] Desktop: day strip plus that day's times grouped by part of the day; the week's first free day is chosen by default
- [x] Phones: day strip plus the wheel and its confirm button
- [x] Choosing a time still fills "Wybrany termin" and the request sends as before; the existing booking journeys pass unchanged
- [x] New journey tests: `src/test/journeys/start-picker.test.tsx` (desktop day switching and groups; phone wheel and confirm)
- [x] Both modes (light and dark) checked

Implementation: `src/pages/tutorProfile/StartPicker.tsx`, `src/app/useMediaQuery.ts`.

Spec: `.scratch/concept-demo/spec.md`. Vocabulary: `GLOSSARY.md`.

## Comments

**Prototype (2026-12-08).** Question: which "Apple-like" picker? Three variants were compared on a dev-only route `/prototyp/wybor-terminu?variant=A|B|C`, with real data: A, day strip + time pills by part of the day (Apple booking pages); B, day strip + iOS scroll wheel; C, the old grid as a baseline.

**Verdict:** A on desktop, B on phones: pills are quicker with a mouse and keyboard, the wheel feels natural on touch.

The prototype code (page and variant switcher) lives on the local throwaway branch `prototype/start-picker` (commit `809fa07`), not on `concept-demo`.
