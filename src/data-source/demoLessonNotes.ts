import type { LessonNotes, QuizAnswers, QuizQuestionWithAnswer } from '@/domain/lessonNotes'
import type { Lesson } from '@/domain/lessons'
import { addDays, addMinutes, localDateOf, localToInstant, mondayOf } from './localTime'
import type { SeedLessonNotes, SeedQuiz, SeedQuizResult, SeedTutorProfile } from './seed'

/**
 * The demo Students' past lessons and the AI mock attached to them: static
 * Lesson Notes, Quizzes and one Quiz Result. A lesson where either side has
 * no Recording Consent has none of it. Dates are relative to the clock's now.
 */

/** [question, options, index of the correct option] */
type DemoQuestion = [prompt: string, options: string[], correct: number]

interface DemoPastLesson {
  slug: string
  tutorSlug: string
  studentSlug: string
  /** Which of the tutor's Offerings, and Level. */
  offeringIndex: number
  levelId: string
  /** Weeks before this week; the lesson starts at the tutor's first Availability window. */
  weeksAgo: number
  recorded?: { notes: LessonNotes; quiz: DemoQuestion[]; studentAnswers?: number[] }
}

const PAST_LESSONS: DemoPastLesson[] = [
  {
    slug: 'julia-anna-kowalska',
    tutorSlug: 'anna-kowalska',
    studentSlug: 'julia-zielinska',
    offeringIndex: 0,
    levelId: 'matura',
    weeksAgo: 2,
    recorded: {
      notes: {
        summary:
          'Powtórka funkcji kwadratowej przed maturą: postać ogólna, kanoniczna i iloczynowa, wyróżnik i szukanie miejsc zerowych. Na koniec dwa zadania optymalizacyjne z arkusza CKE.',
        sections: [
          {
            heading: 'Najważniejsze wzory',
            points: [
              'Wyróżnik: Δ = b² − 4ac.',
              'Wierzchołek paraboli: p = −b / 2a, q = −Δ / 4a.',
              'Postać kanoniczna: f(x) = a(x − p)² + q.',
              'Dla Δ > 0 dwa miejsca zerowe, dla Δ = 0 jedno, dla Δ < 0 brak.',
            ],
          },
          {
            heading: 'Typowe błędy',
            points: [
              'Zapominanie o znaku minus przy p = −b / 2a.',
              'Mylenie najmniejszej wartości funkcji (q) z argumentem, dla którego jest osiągana (p).',
            ],
          },
          {
            heading: 'Do powtórzenia przed kolejną lekcją',
            points: ['Zadania 4–7 z arkusza próbnego.', 'Nierówności kwadratowe i odczytywanie ich z wykresu.'],
          },
        ],
      },
      quiz: [
        ['Ile wynosi wyróżnik Δ dla f(x) = x² − 6x + 9?', ['0', '36', '−36', '9'], 0],
        ['Jaka jest pierwsza współrzędna wierzchołka paraboli y = 2x² − 8x + 1?', ['−2', '2', '4', '8'], 1],
        ['Ile miejsc zerowych ma funkcja kwadratowa, gdy Δ < 0?', ['Dwa', 'Jedno', 'Żadnego'], 2],
        ['Która postać to postać kanoniczna?', ['a(x − x₁)(x − x₂)', 'a(x − p)² + q', 'ax² + bx + c'], 1],
      ],
    },
  },
  {
    slug: 'julia-magdalena-kaminska',
    tutorSlug: 'magdalena-kaminska',
    studentSlug: 'julia-zielinska',
    offeringIndex: 1,
    levelId: 'matura',
    weeksAgo: 1,
    recorded: {
      notes: {
        summary:
          'Jak napisać rozprawkę maturalną: od tezy, przez argumenty z lektur obowiązkowych, do zakończenia. Przeanalizowaliśmy temat o samotności bohatera na przykładzie „Lalki” i „Dziadów cz. III”.',
        sections: [
          {
            heading: 'Budowa rozprawki',
            points: [
              'Wstęp kończy się jasno sformułowaną tezą lub hipotezą.',
              'Każdy akapit to jeden argument, przykład z lektury i wniosek.',
              'Zakończenie wraca do tezy i ją potwierdza, bez nowych argumentów.',
            ],
          },
          {
            heading: 'Argumenty z lektur',
            points: [
              'Wokulski: samotność człowieka między dwoma światami społecznymi.',
              'Konrad z „Dziadów cz. III”: samotność buntownika wobec Boga.',
            ],
          },
          {
            heading: 'Zadanie domowe',
            points: ['Napisać wstęp i jeden akapit argumentacyjny do tematu z arkusza majowego.'],
          },
        ],
      },
      quiz: [
        ['Czym powinien kończyć się wstęp rozprawki?', ['Streszczeniem lektury', 'Tezą lub hipotezą', 'Cytatem'], 1],
        ['Ile argumentów powinien zawierać jeden akapit?', ['Jeden', 'Dwa', 'Wszystkie'], 0],
        ['Co robimy w zakończeniu rozprawki?', ['Dodajemy nowy argument', 'Wracamy do tezy', 'Streszczamy lekturę'], 1],
      ],
      studentAnswers: [1, 1, 1],
    },
  },
  {
    slug: 'aleksandra-michal-lewandowski',
    tutorSlug: 'michal-lewandowski',
    studentSlug: 'aleksandra-mazur',
    offeringIndex: 0,
    levelId: 'liceum',
    weeksAgo: 1,
    recorded: {
      notes: {
        summary:
          'Wprowadzenie do węglowodorów: alkany, alkeny i alkiny, ich wzory ogólne i nazewnictwo. Zrobiliśmy reakcję spalania metanu i przyłączania bromu do etenu.',
        sections: [
          {
            heading: 'Wzory ogólne',
            points: ['Alkany: CₙH₂ₙ₊₂.', 'Alkeny: CₙH₂ₙ.', 'Alkiny: CₙH₂ₙ₋₂.'],
          },
          {
            heading: 'Reakcje',
            points: [
              'Spalanie całkowite: CH₄ + 2O₂ → CO₂ + 2H₂O.',
              'Alkeny odbarwiają wodę bromową (reakcja przyłączania).',
            ],
          },
        ],
      },
      quiz: [
        ['Jaki jest wzór ogólny alkenów?', ['CₙH₂ₙ₊₂', 'CₙH₂ₙ', 'CₙH₂ₙ₋₂'], 1],
        ['Który węglowodór odbarwia wodę bromową?', ['Etan', 'Eten', 'Metan'], 1],
        ['Co powstaje przy całkowitym spalaniu metanu?', ['CO i H₂', 'CO₂ i H₂O', 'C i H₂O'], 1],
      ],
    },
  },
  // Kacper has no Recording Consent: the lesson took place but wasn't recorded.
  {
    slug: 'kacper-piotr-nowak',
    tutorSlug: 'piotr-nowak',
    studentSlug: 'kacper-szymanski',
    offeringIndex: 0,
    levelId: 'e8',
    weeksAgo: 1,
  },
]

function quizOf(lessonId: string, questions: DemoQuestion[]): SeedQuiz {
  return {
    lessonId,
    questions: questions.map(([prompt, options, correct], index): QuizQuestionWithAnswer => {
      const id = `${lessonId}-q${String(index + 1)}`
      return {
        id,
        prompt,
        options: options.map((text, optionIndex) => ({ id: `${id}-${String(optionIndex + 1)}`, text })),
        correctOptionId: `${id}-${String(correct + 1)}`,
      }
    }),
  }
}

export function demoLessonNotes(
  nowIso: string,
  tutorProfiles: SeedTutorProfile[],
): {
  lessons: Lesson[]
  lessonNotes: SeedLessonNotes[]
  quizzes: SeedQuiz[]
  quizResults: SeedQuizResult[]
} {
  const thisMonday = mondayOf(localDateOf(nowIso))
  const lessons: Lesson[] = []
  const lessonNotes: SeedLessonNotes[] = []
  const quizzes: SeedQuiz[] = []
  const quizResults: SeedQuizResult[] = []

  for (const past of PAST_LESSONS) {
    const tutorId = `tutor-${past.tutorSlug}`
    const profile = tutorProfiles.find((each) => each.tutorId === tutorId)
    const window = profile?.availability[0]
    const offering = profile?.offerings[past.offeringIndex]
    if (window === undefined || offering === undefined) continue
    const length = offering.lengths[0] ?? 60
    const id = `lesson-past-${past.slug}`
    const start = localToInstant(addDays(thisMonday, -7 * past.weeksAgo + window.weekday - 1), window.start)
    lessons.push({
      id,
      tutorId,
      studentId: `student-${past.studentSlug}`,
      offeringId: offering.id,
      levelId: past.levelId,
      start,
      length,
      price: (offering.hourlyRate * length) / 60,
      status: 'scheduled',
      // Already started, so whether it was recorded is settled.
      recorded: past.recorded !== undefined,
    })
    if (past.recorded === undefined) continue

    lessonNotes.push({ lessonId: id, notes: past.recorded.notes })
    const quiz = quizOf(id, past.recorded.quiz)
    quizzes.push(quiz)
    const chosen = past.recorded.studentAnswers
    if (chosen !== undefined) {
      const answers: QuizAnswers = Object.fromEntries(
        quiz.questions.map((question, index) => [
          question.id,
          question.options[chosen[index] ?? 0]?.id ?? '',
        ]),
      )
      // Taken a day after the lesson.
      quizResults.push({ lessonId: id, submittedAt: addMinutes(start, 24 * 60), answers })
    }
  }
  return { lessons, lessonNotes, quizzes, quizResults }
}
