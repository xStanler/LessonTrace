# LessonTrace business plan (draft)

This draft is built from what the project already records: the spec (`.scratch/concept-demo/spec.md`), `GLOSSARY.md` and ADR 0001. Each answer carries a tag showing where it comes from:

- **[Decided]**: already settled in the spec, glossary or ADR.
- **[Proposed]**: my recommendation, worked out from those decisions. Confirm it or change it.
- **[Open]**: neither the project nor our conversation answers it. It needs your input or `/research`.

No market figures appear below. None are recorded in the project, and I won't invent them.

---

## 1. Summary

LessonTrace is a Polish online tutoring marketplace. Students find a tutor, book lessons, and take them live inside LessonTrace. Afterwards they get AI-generated Lesson Notes and a Quiz, so they can focus on the lesson instead of taking notes. The tutor sees the Quiz Result and knows what to revisit. **[Decided]**

The AI follow-up (Lesson Notes, Quiz, Quiz Result) is the product's main selling point and what sets it apart. The rest of the product is a marketplace with booking rules, which competitors already offer. **[Decided]**

The current stage is a frontend-only concept demo, built before any money goes into a backend, video or AI. **[Decided]**

## 2. Problem and customer

| Question | Answer |
|---|---|
| Who uses it? | Two sides: **Students** and **Tutors**. **[Decided]** |
| Who pays? | **[Proposed]** Tutors, through a subscription (see §5). Students and parents use it for free. For school-age students, the parent is the real decision-maker, so marketing to students has to convince parents too. **[Open]**: whether parents get their own role or view. |
| Student pain | Finding a tutor they can trust (Reviews, Rating, Certificates, the public Late Cancellation count), arranging times without messaging back and forth (Availability and Lesson Requests), and not remembering the lesson afterwards (Lesson Notes, Quiz). **[Decided]**, inferred from the feature set. |
| Tutor pain | Finding students, scheduling and recurring lessons (Lesson Series), cancellations and No-shows, and checking whether the student understood (Quiz Result). **[Decided]**, inferred from the feature set. |
| Segments | All levels in the catalogue: Szkoła podstawowa, E8, Liceum, Matura, Studia, Olimpiada / Konkursy, Inne. **[Decided]** **[Proposed]** For launch, focus on **E8 and Matura**. Exam pressure is high, students revise a lot, and notes plus quizzes fit revision best. |
| Subjects | A fixed curated list. The demo seeds 5–6 subjects, e.g. Matematyka and Angielski. **[Decided]** **[Proposed]** Launch with Matematyka and Angielski, the subjects most in demand for exams. |
| Evidence the pain is real | **[Open]**: no interviews or surveys are recorded. Running about 10 tutor and 10 student or parent conversations with the demo is the cheapest validation. |

## 3. Market

| Question | Answer |
|---|---|
| Geography | Poland only. Polish UI, PLN prices and the Europe/Warsaw time zone, with no i18n. **[Decided]** Expansion abroad is out of scope for now. |
| Market size (students using korepetycje, tutor count, market value) | **[Open]**: run `/research` for cited Polish figures (GUS, CBOS and industry reports on private tutoring). |
| Typical hourly rates by level | **[Open]**: `/research` again. The model already supports different rates per Level through Offerings. **[Decided]** |

## 4. Competition and positioning

| Question | Answer |
|---|---|
| Alternatives | Word of mouth and Facebook groups, Polish listing sites (e.g. e-korepetycje.net), and international marketplaces (e.g. Superprof, Preply). **[Proposed]**: this list is my own and hasn't been checked. |
| Edge | **The lesson happens inside LessonTrace and leaves a trace**: shared Lesson Notes, a Quiz and a Quiz Result for the tutor. Listing sites end at the introduction; LessonTrace also covers the lesson and what happens after it. **[Decided]** |
| Trust features | Reviews only from students with a completed Booking, the public Late Cancellation count, Certificates you can open, and tutor vetting later (the Approved Tutor flag already exists). **[Decided]** |
| Defensibility | **[Proposed]** The AI itself can be copied. What's harder to copy is the history built up in one place: notes, quizzes, reviews and schedules per student–tutor pair, which makes leaving costly. The lesson room and booking flow keep both sides on the platform. |

## 5. Business model and pricing

| Question | Answer |
|---|---|
| Payments | Off-platform in the demo; prices are only informational. **[Decided]** |
| Revenue model | **[Proposed]** **Freemium tutor subscription**: <br>• **Free**: a Tutor Profile, search listing and booking tools. <br>• **Paid**: recorded lessons with Lesson Notes, Quiz and Quiz Result, plus later extras such as priority in search and a verified badge. <br>Reasoning: payments happen off-platform, so a commission can't be enforced. AI processing is the main variable cost, so it belongs in the paid tier (see §6). |
| Alternative model | **[Proposed]**, worth weighing: on-platform payments (Przelewy24 / BLIK / Stripe) plus a commission. It earns more per lesson and makes it harder for tutors to take students off-platform. But it needs payments, invoicing and legal work that the spec deliberately left out. |
| Prices | **[Open]**: they depend on the AI cost per lesson (§6) and on what tutors earn per hour (§3). |
| Recording Consent and price | Withdrawing Recording Consent never changes the lesson price. **[Decided]** This fits the tutor-pays model, because the student is never charged extra for AI. |

## 6. Costs

| Item | Answer |
|---|---|
| AI per lesson (transcription + notes + quiz) | **[Open]**, and the most important cost to measure. Polish transcription quality is a known unknown in the spec. **[Decided]** **[Proposed]** Measure it in a `/prototype` on 3–5 real recorded lessons before setting prices. |
| Video for the lesson room | **[Open]**: the provider and its cost are a known unknown in the spec. **[Decided]** Options are a hosted service (Daily, LiveKit Cloud, Twilio) or self-hosted (Jitsi, LiveKit). |
| Backend, hosting, auth, database | **[Open]**. Swapping in a real backend later is cheap by design: only the `DataSource` implementation changes. **[Decided]** |
| Demo costs | About zero. The demo is static, frontend-only and keeps its data in localStorage. **[Decided]** |
| People | **[Open]**: see §9. |

## 7. Go-to-market

| Question | Answer |
|---|---|
| Cold start | **[Proposed]** Bring tutors on first, since a marketplace with no tutors has nothing to offer students. Hand-recruit about 10–20 tutors in the launch subjects and levels. Tutor onboarding already shows what's missing before a profile appears in search. **[Decided]** |
| First students | **[Proposed]** Through the tutors: each brings their existing students, who get the AI notes. Then Matura and E8 communities (TikTok, Instagram, revision groups) and SEO pages for "korepetycje z matematyki matura". |
| Launch shape | **[Proposed]** A closed beta with one or two subjects and the E8/Matura levels, timed before an exam season. |
| Demo use | The demo is the sales tool. "Log in as…" and "reset demo data" let you show both sides of a booking live. **[Decided]** |
| Marketing budget | **[Open]** |

## 8. Legal and compliance

| Question | Answer |
|---|---|
| Recording Consent | Each user gives it once at sign-up, can sign up without it and can change it at any time. Lessons are recorded only when both sides consent, and the UI warns when a lesson won't be recorded. **[Decided]** |
| Minors | **[Open]**, and important. Under RODO, users under 16 need a parent's consent, and E8 students are around 14. The spec has no parental-consent flow yet. **[Proposed]** Settle this before the real AI pipeline goes live. |
| Data storage and processors | GDPR handling of recordings is a known unknown in the spec. **[Decided]** **[Proposed]** Keep processors and storage in the EU, delete raw recordings once notes are generated, and sign a DPA with each AI and video vendor. |
| Tutor status | **[Proposed]** Tutors are independent and invoice or collect from students themselves, which is consistent with off-platform payment. LessonTrace invoices tutors only for the subscription. |
| Legal entity | **[Open]** |

## 9. Team and roadmap

| Item | Answer |
|---|---|
| Team | One founder, building the demo with AI-assisted development. **[Decided]**: the spec says "the founder". **[Open]**: who else joins, the hours per week, and the skills missing (marketing, legal). |
| Milestone 1: concept demo | 15 tickets in `.scratch/concept-demo/issues/`, from foundations and the landing page through to a full demo walkthrough. **[Decided]** |
| Milestone 2: technical unknowns | Video provider, AI pipeline (Polish transcription, notes and quiz generation) and GDPR for recordings, planned with `/wayfinder`. **[Decided]**: these are the spec's own next candidates. |
| Milestone 3: real backend | Replace the mock `DataSource` with a real backend that passes the same contract test suite. **[Decided]** |
| Milestone 4: beta | **[Proposed]** A closed beta with hand-recruited tutors, then the paid tier. |
| Dates | **[Open]** |

## 10. Success metrics

**[Proposed]** These come straight from the domain model, so each one is countable on the platform:

- **Tutors with a complete profile** (this is supply).
- **Lesson Requests per week**, and the share of them **approved**.
- **Lessons completed per week**, and the share **recorded** (both sides consented).
- **Quizzes taken per recorded lesson** (shows whether students value the AI follow-up).
- **Active Lesson Series** (repeat use).
- **Paying tutors**, and the share of tutors who start paying.

Targets at 6 and 12 months: **[Open]**.

## 11. Funding

| Question | Answer |
|---|---|
| What the demo is for | To show the concept convincingly before investing in a backend, video and AI. **[Decided]** **[Open]**: who it's shown to (investors, tutors, a grant or accelerator). |
| Funding need | **[Open]**. The demo costs nothing to run, and the real spending starts at milestone 2. Polish options to look into include PARP programmes, PFR-backed accelerators and angels. **[Proposed]** |

## 12. Risks

| Risk | Mitigation |
|---|---|
| Cold start: no tutors means no students | Recruit tutors by hand, and give them free tools that are useful even with only their existing students. **[Proposed]** |
| AI cost per lesson eats the margin | Measure it before setting prices, and include AI only in the paid tier. **[Proposed]** |
| Poor Polish transcription weakens the selling point | Prototype on real lessons early, in milestone 2. **[Decided]** as a known unknown. |
| RODO and minors | Add parental consent and EU-only processors before real recordings start. **[Proposed]** |
| Tutors take students off-platform | Off-platform payment makes this easy. Counter it with the value students get on-platform (notes, quizzes, history) rather than with fees. **[Proposed]** |
| Competitors add AI notes | Build up the shared history per student–tutor pair and launch in a focused niche first. **[Proposed]** |

---

## What only you can fill in

1. Who sees the demo first, and why (§11).
2. Whether the tutor subscription model is acceptable, or whether you want on-platform payments with a commission (§5).
3. The launch subjects and levels: are Matematyka/Angielski and E8/Matura right? (§2)
4. The team, hours and dates (§9).
5. The legal entity and budget (§7, §8).

To be done by an agent: market figures and competitor prices (`/research`), and AI and video cost per lesson (a `/prototype` in milestone 2).
