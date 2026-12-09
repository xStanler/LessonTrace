import type { TutorSearchQuery, TutorSort, User } from '@/domain/tutors'

export const paths = {
  landing: '/',
  findTutor: '/korepetytorzy',
  tutorProfile: '/korepetytorzy/:tutorId',
  logIn: '/zaloguj',
  tutorDashboard: '/panel/korepetytor',
  studentDashboard: '/panel/uczen',
  signUp: '/rejestracja',
  settings: '/ustawienia',
  /** The Tutor Dashboard's profile, Offerings, Certificates and Availability editor. */
  tutorProfileEditor: '/panel/korepetytor/profil',
  /** A lesson's Lesson Notes, for its tutor and student. */
  lessonNotes: '/lekcje/:lessonId/notatki',
  /** A lesson's Quiz, taken by its student. */
  quiz: '/lekcje/:lessonId/quiz',
  /** A lesson's Quiz Result, as its tutor sees it. */
  quizResult: '/lekcje/:lessonId/wynik-quizu',
  /** The placeholder lesson room behind "Join lesson". */
  lessonRoom: '/lekcje/:lessonId/pokoj',

  // Static screens of the "paper and ink" design, drawn with sample data and
  // not yet backed by the DataSource.
  pricing: '/cennik',
  learningHistory: '/panel/uczen/historia',
  tutorCalendar: '/panel/korepetytor/kalendarz',
  tutorStudents: '/panel/korepetytor/uczniowie',
  tutorOnboarding: '/panel/korepetytor/pierwsze-kroki',
  billing: '/ustawienia/subskrypcja',
  parentView: '/panel/rodzic',
  parentConsent: '/zgoda-rodzica',
  emailVerification: '/konto/weryfikacja',
  passwordReset: '/konto/reset-hasla',
  emailTemplates: '/szablony-e-maili',
  serverError: '/blad',
} as const

/** Landing page sections the public navigation links to. */
export const landingSections = {
  howItWorks: '/#jak-to-dziala',
  forTutors: '/#dla-korepetytorow',
  forParents: '/#dla-rodzicow',
} as const

/** The dashboard a user lands on after logging in. */
export function dashboardPathFor(user: User) {
  return user.roles.includes('tutor') ? paths.tutorDashboard : paths.studentDashboard
}

/** The search param naming where "log in as…" returns to afterwards. */
export const logInReturnKey = 'powrot'

/** The "log in as…" picker, returning to `returnTo` (an app path) after. */
export function logInUrl(returnTo: string) {
  return `${paths.logIn}?${new URLSearchParams({ [logInReturnKey]: returnTo }).toString()}`
}

/** The app path to return to after logging in, or null if none or not local. */
export function parseLogInReturn(params: URLSearchParams): string | null {
  const returnTo = params.get(logInReturnKey)
  return returnTo?.startsWith('/') && !returnTo.startsWith('//') ? returnTo : null
}

/** The placeholder room of one lesson. */
export function lessonRoomUrl(lessonId: string) {
  return `/lekcje/${encodeURIComponent(lessonId)}/pokoj`
}

export function tutorProfileUrl(tutorId: string) {
  return `${paths.findTutor}/${encodeURIComponent(tutorId)}`
}

/** Search params for find-a-tutor. Subject and Level values are catalogue ids. */
export const findTutorQueryKeys = {
  subject: 'przedmiot',
  level: 'poziom',
  minHourlyRate: 'cenaOd',
  maxHourlyRate: 'cenaDo',
  sort: 'sort',
} as const

/** URL values for each sort. The default sort is left out of the URL. */
const sortParamValues: Record<TutorSort, string> = {
  'price-asc': 'cena-rosnaco',
  'price-desc': 'cena-malejaco',
  'rating-desc': 'ocena',
}
const DEFAULT_SORT: TutorSort = 'price-asc'

/** The find-a-tutor filters, in the shape the DataSource search takes. */
export type FindTutorFilters = TutorSearchQuery

export function findTutorSearchParams(filters: FindTutorFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.subjectId) params.set(findTutorQueryKeys.subject, filters.subjectId)
  if (filters.levelId) params.set(findTutorQueryKeys.level, filters.levelId)
  if (filters.minHourlyRate !== undefined) {
    params.set(findTutorQueryKeys.minHourlyRate, String(filters.minHourlyRate))
  }
  if (filters.maxHourlyRate !== undefined) {
    params.set(findTutorQueryKeys.maxHourlyRate, String(filters.maxHourlyRate))
  }
  if (filters.sort && filters.sort !== DEFAULT_SORT) {
    params.set(findTutorQueryKeys.sort, sortParamValues[filters.sort])
  }
  return params
}

export function findTutorUrl(filters: FindTutorFilters) {
  const query = findTutorSearchParams(filters).toString()
  return query ? `${paths.findTutor}?${query}` : paths.findTutor
}

function parseRate(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined
  const rate = Number(value)
  return Number.isFinite(rate) && rate >= 0 ? rate : undefined
}

/** Reads find-a-tutor filters from the URL, ignoring anything malformed. */
export function parseFindTutorParams(params: URLSearchParams): FindTutorFilters {
  const sortValue = params.get(findTutorQueryKeys.sort)
  const sort = (Object.keys(sortParamValues) as TutorSort[]).find(
    (candidate) => sortParamValues[candidate] === sortValue,
  )
  return {
    subjectId: params.get(findTutorQueryKeys.subject) ?? undefined,
    levelId: params.get(findTutorQueryKeys.level) ?? undefined,
    minHourlyRate: parseRate(params.get(findTutorQueryKeys.minHourlyRate)),
    maxHourlyRate: parseRate(params.get(findTutorQueryKeys.maxHourlyRate)),
    sort: sort ?? DEFAULT_SORT,
  }
}

export function lessonNotesUrl(lessonId: string) {
  return paths.lessonNotes.replace(':lessonId', encodeURIComponent(lessonId))
}

export function quizUrl(lessonId: string) {
  return paths.quiz.replace(':lessonId', encodeURIComponent(lessonId))
}

export function quizResultUrl(lessonId: string) {
  return paths.quizResult.replace(':lessonId', encodeURIComponent(lessonId))
}
