# LessonTrace

A platform for online tutoring: students find a tutor, book lessons, take them live inside LessonTrace, and afterwards receive AI-generated Lesson Notes and a Quiz.

The current milestone is a **frontend-only concept demo** (Polish UI) running against a mock data layer in the browser. See:

- `.scratch/concept-demo/spec.md`: what the demo does
- `GLOSSARY.md`: the domain vocabulary
- `docs/adr/0001-frontend-only-demo-behind-datasource-seam.md`: why everything goes through a `DataSource`

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Typecheck and build for production |
| `npm run lint` | Lint |
| `npm run typecheck` | Typecheck only |
| `npm test` | Run the test suite once (`npm run test:watch` to watch) |

## Layout

- `src/data-source/`: the `DataSource` interface, clock and persistence. `mock/` holds the local mock (all business rules), and `contract/` holds the behaviour suite every implementation must pass.
  - `seed.ts` is the `Seed` type: the starting data a `DataSource` is created with when nothing is saved. `demoSeed.ts` builds the demo data (`createDemoSeed(now)`); tests build small seeds with `contract/fixtures.ts`.
- `src/domain/`: shared domain types and typed domain errors.
- `src/app/`: app shell, routes and React wiring for the `DataSource`.
- `src/pages/`: one component per route.
- `src/components/ui/`: shadcn/ui components.
- `src/test/`: test setup and the `renderApp` harness (full app over an in-memory `DataSource` and fake clock).

Stack: React 19, Vite, TypeScript, React Router, Tailwind CSS v4 with shadcn/ui, and Vitest with Testing Library. All times are ISO timestamps, displayed in `Europe/Warsaw` (`src/config.ts`).
