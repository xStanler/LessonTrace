import type { AvailabilityWindow, LessonLength, Offering, User, Weekday } from '@/domain/tutors'
import { demoBookings } from './demoBookings'
import { demoLessonNotes } from './demoLessonNotes'
import { DEMO_STUDENTS, demoWelcomeNotifications } from './demoStudents'
import { demoSeedProfiles } from './demoSeedProfiles'
import { initialsAvatar } from './initialsAvatar'
import type { Seed, SeedTutorProfile } from './seed'

interface DemoTutor {
  slug: string
  name: string
  /** Leave out to seed a tutor without a photo (an incomplete profile). */
  photo?: false
  bio: string
  approved?: boolean
  recordingConsent?: boolean
  offerings: [subjectId: string, levelIds: string[], hourlyRate: number, lengths: LessonLength[]][]
  availability: [weekday: Weekday, start: string, end: string][]
}

const DEMO_TUTORS: DemoTutor[] = [
  {
    slug: 'anna-kowalska',
    name: 'Anna Kowalska',
    bio: 'Matematyczka z 10-letnim doświadczeniem. Przygotowuję do matury rozszerzonej i pomagam studentom pierwszego roku przetrwać analizę.',
    offerings: [
      ['matematyka', ['liceum', 'matura'], 110, [60, 90]],
      ['matematyka', ['studia'], 150, [90, 120]],
    ],
    availability: [[1, '16:00', '20:00'], [3, '16:00', '20:00'], [6, '09:00', '13:00']],
  },
  {
    slug: 'piotr-nowak',
    name: 'Piotr Nowak',
    bio: 'Uczę matematyki i fizyki w szkole podstawowej. Spokojnie tłumaczę i dużo ćwiczymy przed egzaminem ósmoklasisty.',
    offerings: [
      ['matematyka', ['szkola-podstawowa', 'e8'], 70, [45, 60]],
      ['fizyka', ['szkola-podstawowa', 'e8'], 70, [45, 60]],
    ],
    availability: [[2, '15:00', '19:00'], [4, '15:00', '19:00']],
  },
  {
    slug: 'katarzyna-wisniewska',
    name: 'Katarzyna Wiśniewska',
    bio: 'Lektorka angielskiego z certyfikatem CPE. Konwersacje, matura i przygotowanie do egzaminów Cambridge.',
    recordingConsent: false,
    offerings: [
      ['angielski', ['liceum', 'matura'], 100, [45, 60, 90]],
      ['angielski', ['inne'], 120, [60, 90]],
    ],
    availability: [[1, '08:00', '12:00'], [2, '17:00', '21:00'], [5, '08:00', '12:00']],
  },
  {
    slug: 'tomasz-wojcik',
    name: 'Tomasz Wójcik',
    bio: 'Doktorant fizyki teoretycznej. Prowadzę zajęcia ze studentami i przygotowuję olimpijczyków.',
    approved: false,
    offerings: [
      ['fizyka', ['studia'], 160, [90, 120]],
      ['fizyka', ['olimpiada'], 180, [90, 120]],
      ['matematyka', ['olimpiada'], 180, [90, 120]],
    ],
    availability: [[3, '18:00', '22:00'], [7, '10:00', '16:00']],
  },
  {
    slug: 'magdalena-kaminska',
    name: 'Magdalena Kamińska',
    bio: 'Polonistka. Pomagam pisać rozprawki, analizować lektury i spokojnie podejść do matury z polskiego.',
    offerings: [
      ['polski', ['szkola-podstawowa', 'e8'], 80, [45, 60]],
      ['polski', ['liceum', 'matura'], 95, [60, 90]],
    ],
    availability: [[1, '14:00', '18:00'], [4, '14:00', '18:00']],
  },
  {
    slug: 'michal-lewandowski',
    name: 'Michał Lewandowski',
    bio: 'Chemik z pasją do doświadczeń. Tłumaczę chemię organiczną tak, żeby wreszcie miała sens.',
    offerings: [
      ['chemia', ['liceum', 'matura'], 105, [60, 90]],
      ['chemia', ['studia'], 140, [90]],
    ],
    availability: [[2, '16:00', '20:00'], [5, '16:00', '20:00']],
  },
  {
    slug: 'agnieszka-zielinska',
    name: 'Agnieszka Zielińska',
    bio: 'Germanistka, wcześniej pracowałam w Berlinie. Niemiecki od podstaw i do matury.',
    offerings: [
      ['niemiecki', ['szkola-podstawowa', 'liceum'], 85, [45, 60]],
      ['niemiecki', ['matura'], 100, [60, 90]],
    ],
    availability: [[1, '17:00', '20:00'], [3, '17:00', '20:00'], [5, '17:00', '20:00']],
  },
  {
    slug: 'jakub-szymanski',
    name: 'Jakub Szymański',
    bio: 'Student matematyki stosowanej. Tanio i skutecznie: zadania z liceum i przygotowanie do E8.',
    offerings: [
      ['matematyka', ['e8', 'liceum'], 60, [45, 60, 90]],
    ],
    availability: [[2, '18:00', '22:00'], [6, '10:00', '18:00']],
  },
  {
    slug: 'ewa-dabrowska',
    name: 'Ewa Dąbrowska',
    bio: 'Native-level English, 15 lat w nauczaniu. Angielski biznesowy dla dorosłych i studentów.',
    offerings: [
      ['angielski', ['studia', 'inne'], 140, [60, 90, 120]],
    ],
    availability: [[1, '07:00', '10:00'], [4, '07:00', '10:00']],
  },
  {
    slug: 'krzysztof-kozlowski',
    name: 'Krzysztof Kozłowski',
    bio: 'Fizyk i matematyk, finalista olimpiady fizycznej. Uczę rozumienia, a nie wkuwania wzorów.',
    approved: false,
    offerings: [
      ['fizyka', ['liceum', 'matura'], 115, [60, 90]],
      ['matematyka', ['matura'], 115, [60, 90]],
    ],
    availability: [[3, '15:00', '19:00'], [6, '12:00', '16:00']],
  },
  {
    slug: 'joanna-jankowska',
    name: 'Joanna Jankowska',
    bio: 'Uczę angielskiego dzieci i młodzież. Dużo mówimy, gramy i śpiewamy, a gramatyka wchodzi sama.',
    offerings: [
      ['angielski', ['szkola-podstawowa', 'e8'], 75, [45, 60]],
    ],
    availability: [[2, '14:00', '18:00'], [4, '14:00', '18:00']],
  },
  {
    slug: 'pawel-mazur',
    name: 'Paweł Mazur',
    bio: 'Chemik, przygotowuję do olimpiady chemicznej i matury rozszerzonej. Moi uczniowie zdobywali tytuły laureatów.',
    offerings: [
      ['chemia', ['olimpiada'], 200, [90, 120]],
      ['chemia', ['matura'], 130, [60, 90]],
    ],
    availability: [[5, '15:00', '20:00'], [7, '12:00', '18:00']],
  },
  {
    slug: 'zofia-krawczyk',
    name: 'Zofia Krawczyk',
    bio: 'Polonistka i redaktorka. Pomagam studentom z pracami pisemnymi, a dorosłym z poprawną polszczyzną.',
    offerings: [
      ['polski', ['studia', 'inne'], 120, [60, 90]],
      ['polski', ['olimpiada'], 140, [90]],
    ],
    availability: [[1, '18:00', '21:00'], [3, '18:00', '21:00']],
  },
  // Incomplete profiles: never listed in search.
  {
    slug: 'marek-pietrzak',
    name: 'Marek Pietrzak',
    bio: 'Uczę niemieckiego od niedawna, wolne terminy dodam wkrótce.',
    offerings: [['niemiecki', ['liceum'], 70, [60]]],
    availability: [],
  },
  {
    slug: 'barbara-grabowska',
    name: 'Barbara Grabowska',
    photo: false,
    bio: '',
    offerings: [],
    availability: [[2, '10:00', '12:00']],
  },
]

function demoTutor(tutor: DemoTutor): { user: User; profile: SeedTutorProfile } {
  const id = `tutor-${tutor.slug}`
  const offerings: Offering[] = tutor.offerings.map(
    ([subjectId, levelIds, hourlyRate, lengths], index) => ({
      id: `${id}-offering-${String(index + 1)}`,
      subjectId,
      levelIds,
      hourlyRate,
      lengths,
    }),
  )
  const availability: AvailabilityWindow[] = tutor.availability.map(
    ([weekday, start, end], index) => ({
      id: `${id}-availability-${String(index + 1)}`,
      weekday,
      start,
      end,
    }),
  )
  return {
    user: {
      id,
      name: tutor.name,
      photoUrl: tutor.photo === false ? null : initialsAvatar(tutor.name),
      roles: ['tutor'],
      recordingConsent: tutor.recordingConsent ?? true,
    },
    profile: {
      tutorId: id,
      bio: tutor.bio,
      approved: tutor.approved ?? true,
      offerings,
      availability,
    },
  }
}

/**
 * The demo data the app starts with (spec "Seed data"). Dates are built
 * relative to `nowIso` (the clock's now) so the demo always looks current;
 * "reset demo data" calls it again. The demo Students start with past
 * lessons (Lesson Notes, Quizzes), Reviews and bookings in progress (a
 * Lesson Series, upcoming lessons, pending requests, a Counter-proposal and
 * Reschedule Proposals), so every flow is visible at once. The "log in as…"
 * picker offers every tutor and the demo Students, not the background
 * authors of Reviews.
 */
export function createDemoSeed(nowIso: string): Seed {
  const tutors = DEMO_TUTORS.map(demoTutor)
  const tutorProfiles = tutors.map((each) => each.profile)
  const extras = demoSeedProfiles(nowIso, tutorProfiles)
  const afterLessons = demoLessonNotes(nowIso, tutorProfiles)
  const inProgress = demoBookings(nowIso, tutorProfiles)
  const personas = [...tutors.map((each) => each.user), ...DEMO_STUDENTS]
  return {
    users: [...personas, ...extras.users],
    tutorProfiles,
    certificates: extras.certificates,
    reviews: extras.reviews,
    lessons: [...extras.lessons, ...afterLessons.lessons, ...inProgress.lessons],
    bookings: inProgress.bookings,
    lessonRequests: inProgress.lessonRequests,
    rescheduleProposals: inProgress.rescheduleProposals,
    lateCancellationRequests: inProgress.lateCancellationRequests,
    lessonNotes: afterLessons.lessonNotes,
    quizzes: afterLessons.quizzes,
    quizResults: afterLessons.quizResults,
    notifications: [...demoWelcomeNotifications(personas, nowIso), ...inProgress.notifications],
    demoUserIds: personas.map((each) => each.id),
  }
}
