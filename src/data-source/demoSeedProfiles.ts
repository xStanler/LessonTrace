import type { Lesson, LessonStatus } from '@/domain/lessons'
import type { Review } from '@/domain/profiles'
import type { User } from '@/domain/tutors'
import { certificatePlaceholder } from './certificatePlaceholder'
import { initialsAvatar } from './initialsAvatar'
import { addDays, addMinutes, localDateOf, localToInstant, mondayOf } from './localTime'
import type { SeedCertificate, SeedTutorProfile } from './seed'

/**
 * The demo seed's Tutor Profile extras: Certificates, Reviews (with the
 * students who wrote them) and lessons that show as booked on the calendar
 * or count as Late Cancellations. Dates are relative to the clock's now.
 */

/** Students who have reviewed seeded tutors. */
const REVIEWERS: { slug: string; name: string }[] = [
  { slug: 'ola-wrobel', name: 'Ola Wróbel' },
  { slug: 'kuba-lis', name: 'Kuba Lis' },
  { slug: 'zosia-sikora', name: 'Zosia Sikora' },
  { slug: 'bartek-kaczmarek', name: 'Bartek Kaczmarek' },
  { slug: 'hania-baran', name: 'Hania Baran' },
  { slug: 'igor-pawlak', name: 'Igor Pawlak' },
]

const CERTIFICATES: Record<string, [name: string, issuer: string, year: number][]> = {
  'anna-kowalska': [
    ['Magister matematyki', 'Uniwersytet Warszawski', 2014],
    ['Egzaminator maturalny z matematyki', 'Centralna Komisja Egzaminacyjna', 2018],
  ],
  'piotr-nowak': [['Nauczyciel dyplomowany', 'Kuratorium Oświaty w Krakowie', 2016]],
  'katarzyna-wisniewska': [
    ['Certificate of Proficiency in English (CPE)', 'Cambridge Assessment English', 2017],
    ['Magister filologii angielskiej', 'Uniwersytet Jagielloński', 2015],
  ],
  'tomasz-wojcik': [['Magister fizyki', 'Politechnika Warszawska', 2022]],
  'magdalena-kaminska': [['Magister filologii polskiej', 'Uniwersytet Wrocławski', 2012]],
  'michal-lewandowski': [['Magister chemii', 'Uniwersytet Gdański', 2019]],
  'agnieszka-zielinska': [
    ['Goethe-Zertifikat C2', 'Goethe-Institut', 2016],
    ['Magister germanistyki', 'Uniwersytet im. Adama Mickiewicza', 2013],
  ],
  'ewa-dabrowska': [['CELTA', 'Cambridge Assessment English', 2010]],
  'krzysztof-kozlowski': [['Finalista Olimpiady Fizycznej', 'Komitet Główny Olimpiady Fizycznej', 2015]],
  'joanna-jankowska': [['Certyfikat metodyki nauczania dzieci', 'British Council', 2020]],
  'pawel-mazur': [
    ['Doktor nauk chemicznych', 'Uniwersytet Warszawski', 2017],
    ['Opiekun laureatów Olimpiady Chemicznej', 'Komitet Główny Olimpiady Chemicznej', 2023],
  ],
  'zofia-krawczyk': [['Magister filologii polskiej', 'Uniwersytet Łódzki', 2011]],
}

/** [reviewer slug, stars, text, days ago] per tutor. */
const REVIEWS: Record<string, [string, number, string | null, number][]> = {
  'anna-kowalska': [
    ['ola-wrobel', 5, 'Dzięki Pani Annie zdałam maturę rozszerzoną na 92%. Tłumaczy cierpliwie i konkretnie.', 12],
    ['kuba-lis', 5, 'Analiza wreszcie przestała być czarną magią.', 30],
    ['zosia-sikora', 4, 'Bardzo dobre lekcje, czasem trochę za szybkie tempo.', 55],
  ],
  'piotr-nowak': [
    ['hania-baran', 5, 'Syn polubił matematykę, a egzamin ósmoklasisty poszedł świetnie.', 20],
    ['igor-pawlak', 4, null, 41],
  ],
  'katarzyna-wisniewska': [
    ['bartek-kaczmarek', 5, 'Świetne konwersacje, dużo się nauczyłem przed CAE.', 8],
    ['ola-wrobel', 5, 'Profesjonalnie i miło. Polecam!', 26],
    ['kuba-lis', 4, 'Dobre przygotowanie do matury ustnej.', 60],
  ],
  'tomasz-wojcik': [
    ['igor-pawlak', 4, 'Zna fizykę na wylot, ale zdarzyło się, że odwołał zajęcia w ostatniej chwili.', 15],
    ['bartek-kaczmarek', 3, 'Merytorycznie super, organizacyjnie gorzej.', 45],
  ],
  'magdalena-kaminska': [
    ['julia-zielinska', 5, 'Rozprawka przestała mnie stresować, wiem, jak ułożyć argumenty.', 5],
    ['zosia-sikora', 5, 'Rozprawki w końcu mają sens. Dziękuję!', 10],
    ['hania-baran', 5, null, 33],
  ],
  'michal-lewandowski': [
    ['aleksandra-mazur', 4, 'Dużo doświadczeń na ekranie, łatwiej zapamiętać reakcje.', 4],
    ['kuba-lis', 4, 'Chemia organiczna zrozumiała po trzech lekcjach.', 18],
    ['igor-pawlak', 4, null, 50],
  ],
  'agnieszka-zielinska': [
    ['ola-wrobel', 5, 'Bardzo przyjazna atmosfera, dużo mówimy po niemiecku.', 7],
    ['zosia-sikora', 4, 'Dobre materiały do matury.', 39],
  ],
  'jakub-szymanski': [['hania-baran', 4, 'Tanio i skutecznie, tak jak w opisie.', 22]],
  'ewa-dabrowska': [
    ['bartek-kaczmarek', 5, 'Business English na najwyższym poziomie.', 14],
    ['kuba-lis', 5, 'Przygotowała mnie do rozmowy kwalifikacyjnej po angielsku.', 48],
  ],
  'joanna-jankowska': [
    ['hania-baran', 5, 'Córka czeka na każdą lekcję!', 9],
    ['igor-pawlak', 5, null, 27],
    ['zosia-sikora', 4, 'Dużo zabawy, ale też konkretna nauka.', 52],
  ],
  'pawel-mazur': [
    ['bartek-kaczmarek', 5, 'Mistrz. Zostałem laureatem olimpiady.', 25],
    ['ola-wrobel', 5, 'Wymagający, ale efekty są.', 58],
  ],
  // Krzysztof Kozłowski and Zofia Krawczyk have no Reviews yet.
}

/**
 * Lessons per tutor: [reviewer slug, week offset from this week, status,
 * cancelled by]. Each starts at the tutor's first Availability window.
 */
const LESSONS: Record<
  string,
  [string, number, LessonStatus, ('tutor' | 'student')?][]
> = {
  'anna-kowalska': [
    ['ola-wrobel', 1, 'scheduled'],
    ['kuba-lis', 2, 'scheduled'],
    ['zosia-sikora', 3, 'scheduled'],
    ['ola-wrobel', -1, 'completed'],
  ],
  'katarzyna-wisniewska': [
    ['bartek-kaczmarek', 1, 'scheduled'],
    ['ola-wrobel', 2, 'scheduled'],
  ],
  'tomasz-wojcik': [
    ['igor-pawlak', -2, 'late-cancelled', 'tutor'],
    ['bartek-kaczmarek', -4, 'late-cancelled', 'tutor'],
    ['igor-pawlak', 1, 'scheduled'],
  ],
  'magdalena-kaminska': [['zosia-sikora', 1, 'scheduled']],
  'pawel-mazur': [
    ['bartek-kaczmarek', 1, 'scheduled'],
    ['ola-wrobel', -3, 'late-cancelled', 'tutor'],
  ],
}

const studentId = (slug: string) => `student-${slug}`

export function demoSeedProfiles(
  nowIso: string,
  tutorProfiles: SeedTutorProfile[],
): {
  users: User[]
  certificates: SeedCertificate[]
  reviews: Review[]
  lessons: Lesson[]
} {
  const users: User[] = REVIEWERS.map(({ slug, name }) => ({
    id: studentId(slug),
    name,
    photoUrl: initialsAvatar(name),
    roles: ['student'],
    recordingConsent: true,
  }))

  const certificates = Object.entries(CERTIFICATES).flatMap(([slug, list]) =>
    list.map(([name, issuer, year], index) => ({
      id: `tutor-${slug}-certificate-${String(index + 1)}`,
      tutorId: `tutor-${slug}`,
      name,
      issuer,
      year,
      fileUrl: certificatePlaceholder(name, issuer, year),
    })),
  )

  const reviews = Object.entries(REVIEWS).flatMap(([slug, list]) =>
    list.map(([reviewer, stars, text, daysAgo]): Review => {
      const at = addMinutes(nowIso, -daysAgo * 24 * 60)
      return {
        id: `review-${reviewer}-${slug}`,
        tutorId: `tutor-${slug}`,
        studentId: studentId(reviewer),
        stars,
        text,
        createdAt: at,
        updatedAt: at,
      }
    }),
  )

  const thisMonday = mondayOf(localDateOf(nowIso))
  const lessons = Object.entries(LESSONS).flatMap(([slug, list]) => {
    const tutorId = `tutor-${slug}`
    const profile = tutorProfiles.find((each) => each.tutorId === tutorId)
    const window = profile?.availability[0]
    const offering = profile?.offerings[0]
    if (window === undefined || offering === undefined) return []
    const length = offering.lengths[0] ?? 60
    return list.map(([reviewer, weekOffset, status, cancelledBy], index): Lesson => ({
      id: `lesson-${slug}-${String(index + 1)}`,
      tutorId,
      studentId: studentId(reviewer),
      offeringId: offering.id,
      levelId: offering.levelIds[0] ?? '',
      start: localToInstant(
        addDays(thisMonday, weekOffset * 7 + window.weekday - 1),
        window.start,
      ),
      length,
      price: (offering.hourlyRate * length) / 60,
      status,
      ...(cancelledBy === undefined ? {} : { cancelledBy }),
    }))
  })

  return { users, certificates, reviews, lessons }
}
