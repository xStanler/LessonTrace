import type { Clock } from '@/data-source/clock'
import type { Persistence } from '@/data-source/persistence'
import {
  emptySeed,
  type Seed,
  type SeedCertificate,
  type SeedLessonNotes,
  type SeedQuiz,
  type SeedQuizResult,
  type SeedSource,
  type SeedTutorProfile,
} from '@/data-source/seed'
import type { LateCancellationRequest } from '@/domain/cancellation'
import type { Booking, Lesson } from '@/domain/lessons'
import type { Notification } from '@/domain/notifications'
import type { Review } from '@/domain/profiles'
import type { LessonRequest } from '@/domain/requests'
import type { RescheduleProposal } from '@/domain/reschedule'
import type { User } from '@/domain/tutors'

/**
 * Bumped when the shape changes, and when the demo seed gains data an older
 * saved state would hide (12: bookings in progress for the demo Students;
 * 13: a seeded late-cancellation request, and stored lapses).
 */
const STATE_VERSION = 13

/** Everything the mock DataSource remembers. Later slices add collections. */
export interface MockState {
  version: typeof STATE_VERSION
  users: User[]
  tutorProfiles: SeedTutorProfile[]
  certificates: SeedCertificate[]
  reviews: Review[]
  lessons: Lesson[]
  bookings: Booking[]
  lessonRequests: LessonRequest[]
  lateCancellationRequests: LateCancellationRequest[]
  rescheduleProposals: RescheduleProposal[]
  notifications: Notification[]
  lessonNotes: SeedLessonNotes[]
  quizzes: SeedQuiz[]
  quizResults: SeedQuizResult[]
  /** The "log in as…" personas, or null to offer every user. */
  demoUserIds: string[] | null
  /** Who is logged in, or null. Kept with the data, so a reload keeps it. */
  sessionUserId: string | null
}

function stateFromSeed(seed: Seed): MockState {
  const copy = structuredClone(seed)
  return {
    version: STATE_VERSION,
    users: copy.users,
    tutorProfiles: copy.tutorProfiles,
    certificates: copy.certificates ?? [],
    reviews: copy.reviews ?? [],
    lessons: copy.lessons ?? [],
    bookings: copy.bookings ?? [],
    lessonRequests: copy.lessonRequests ?? [],
    lateCancellationRequests: copy.lateCancellationRequests ?? [],
    rescheduleProposals: copy.rescheduleProposals ?? [],
    notifications: copy.notifications ?? [],
    lessonNotes: copy.lessonNotes ?? [],
    quizzes: copy.quizzes ?? [],
    quizResults: copy.quizResults ?? [],
    demoUserIds: copy.demoUserIds ?? null,
    sessionUserId: null,
  }
}

function isMockState(value: unknown): value is MockState {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { version?: unknown }).version === STATE_VERSION
  )
}

/**
 * The in-memory store behind the mock. It loads from persistence once (or
 * from the seed when nothing valid is saved) and writes every change straight
 * back, so the demo survives a page reload.
 */
export interface MockStore {
  read(): MockState
  update(change: (state: MockState) => MockState): MockState
  /** Throws everything away and starts again from a freshly built seed. */
  reset(): void
}

export function createMockStore(
  persistence: Persistence,
  clock: Clock,
  seed: SeedSource = emptySeed,
): MockStore {
  const freshState = () =>
    stateFromSeed(typeof seed === 'function' ? seed(clock.now()) : seed)

  const loaded = persistence.load()
  let state = isMockState(loaded) ? loaded : freshState()
  if (!isMockState(loaded)) persistence.save(state)
  return {
    read: () => state,
    update: (change) => {
      state = change(state)
      persistence.save(state)
      return state
    },
    reset: () => {
      state = freshState()
      persistence.save(state)
    },
  }
}
