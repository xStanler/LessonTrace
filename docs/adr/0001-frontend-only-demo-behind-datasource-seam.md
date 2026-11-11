# Frontend-only demo behind a DataSource seam

The first milestone is a concept demo (find a tutor, Tutor Profile, booking, both dashboards) built with no backend: all data access goes through a single `DataSource` interface, implemented for now by a localStorage-backed mock seeded with demo tutors and students, with a fake "log in as…" picker instead of real auth. We chose this over a real backend from day one to show the concept quickly, and over a throwaway prototype so the UI survives: when the real backend arrives, only the `DataSource` implementation is replaced.
