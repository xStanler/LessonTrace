import type { Seed, SeedCertificate, SeedTutorProfile } from '@/data-source/seed'
import type { Lesson } from '@/domain/lessons'
import type { Notification } from '@/domain/notifications'
import type { Review } from '@/domain/profiles'
import type { LessonRequest } from '@/domain/requests'
import type { AvailabilityWindow, Offering, User } from '@/domain/tutors'

/**
 * Small, explicit fixture builders for contract and app tests. Each builder
 * fills in sensible defaults so a test only spells out what it cares about.
 */

export const PLACEHOLDER_PHOTO = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E'

export type OfferingFixture = Omit<Offering, 'id'> & { id?: string }
export type AvailabilityFixture = Omit<AvailabilityWindow, 'id'> & {
  id?: string
}

export function offering(overrides: Partial<OfferingFixture> = {}): OfferingFixture {
  return {
    subjectId: 'matematyka',
    levelIds: ['liceum'],
    hourlyRate: 100,
    lengths: [60],
    ...overrides,
  }
}

export function availabilityWindow(
  overrides: Partial<AvailabilityFixture> = {},
): AvailabilityFixture {
  return { weekday: 1, start: '16:00', end: '20:00', ...overrides }
}

export interface TutorFixture {
  id: string
  name?: string
  photoUrl?: string | null
  bio?: string
  approved?: boolean
  recordingConsent?: boolean
  offerings?: OfferingFixture[]
  availability?: AvailabilityFixture[]
}

/** A tutor whose profile is complete unless the overrides say otherwise. */
export function tutor({
  id,
  name = id,
  photoUrl = PLACEHOLDER_PHOTO,
  bio = 'Uczę z pasją.',
  approved = true,
  recordingConsent = true,
  offerings = [offering()],
  availability = [availabilityWindow()],
}: TutorFixture): { user: User; profile: SeedTutorProfile } {
  return {
    user: { id, name, photoUrl, roles: ['tutor'], recordingConsent },
    profile: {
      tutorId: id,
      bio,
      approved,
      offerings: offerings.map((each, index) => ({
        id: `${id}-offering-${String(index + 1)}`,
        ...each,
      })),
      availability: availability.map((each, index) => ({
        id: `${id}-availability-${String(index + 1)}`,
        ...each,
      })),
    },
  }
}

/** A student user. */
export function student({
  id,
  name = id,
  recordingConsent = true,
}: {
  id: string
  name?: string
  recordingConsent?: boolean
}): User {
  return { id, name, photoUrl: null, roles: ['student'], recordingConsent }
}

export function certificate(
  overrides: Partial<SeedCertificate> & Pick<SeedCertificate, 'tutorId'>,
): SeedCertificate {
  return {
    id: `${overrides.tutorId}-certificate-${overrides.name ?? 'cpe'}`,
    name: 'Certificate of Proficiency in English',
    issuer: 'Cambridge Assessment English',
    year: 2019,
    fileUrl: null,
    ...overrides,
  }
}

export function review(
  overrides: Partial<Review> & Pick<Review, 'tutorId' | 'studentId'>,
): Review {
  return {
    id: `review-${overrides.studentId}-${overrides.tutorId}`,
    stars: 5,
    text: null,
    createdAt: '2026-02-01T12:00:00.000Z',
    updatedAt: overrides.createdAt ?? '2026-02-01T12:00:00.000Z',
    ...overrides,
  }
}

/** A scheduled 60-minute lesson unless the overrides say otherwise. */
export function lesson(
  overrides: Partial<Lesson> & Pick<Lesson, 'id' | 'tutorId' | 'start'>,
): Lesson {
  return {
    studentId: 'student-ola',
    offeringId: `${overrides.tutorId}-offering-1`,
    levelId: 'liceum',
    length: 60,
    price: 100,
    status: 'scheduled',
    ...overrides,
  }
}

/**
 * A pending one-time 60-minute request for 100 zł, sent at the contract's
 * default now, unless the overrides say otherwise.
 */
export function lessonRequest(
  overrides: Partial<LessonRequest> &
    Pick<LessonRequest, 'id' | 'tutorId' | 'studentId' | 'start'>,
): LessonRequest {
  return {
    offeringId: `${overrides.tutorId}-offering-1`,
    levelId: 'liceum',
    length: 60,
    price: 100,
    message: null,
    messages: [],
    status: 'pending',
    createdAt: '2026-03-02T09:00:00.000Z',
    expiresAt: '2026-03-04T09:00:00.000Z',
    ...overrides,
  }
}

export type NotificationFixture = Pick<Notification, 'id' | 'recipientId'> &
  Partial<Notification>

/** An unread welcome Notification unless the overrides say otherwise. */
export function notification(overrides: NotificationFixture): Notification {
  return {
    type: 'welcome',
    createdAt: '2026-03-01T09:00:00.000Z',
    read: false,
    ...overrides,
  }
}

/** Combines fixture parts into a Seed. */
export function seedWith({
  tutors = [],
  students = [],
  certificates = [],
  reviews = [],
  lessons = [],
  lessonRequests = [],
  notifications = [],
  demoUserIds,
}: {
  tutors?: ReturnType<typeof tutor>[]
  students?: User[]
  certificates?: SeedCertificate[]
  reviews?: Review[]
  lessons?: Lesson[]
  lessonRequests?: LessonRequest[]
  notifications?: Notification[]
  demoUserIds?: string[]
}): Seed {
  return {
    users: [...tutors.map((each) => each.user), ...students],
    tutorProfiles: tutors.map((each) => each.profile),
    certificates,
    reviews,
    lessons,
    lessonRequests,
    notifications,
    demoUserIds,
  }
}
