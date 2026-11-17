import type { Seed, SeedTutorProfile } from '@/data-source/seed'
import type { Notification } from '@/domain/notifications'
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

export interface StudentFixture {
  id: string
  name?: string
  photoUrl?: string | null
  recordingConsent?: boolean
}

/** A demo Student. */
export function student({
  id,
  name = id,
  photoUrl = PLACEHOLDER_PHOTO,
  recordingConsent = true,
}: StudentFixture): User {
  return { id, name, photoUrl, roles: ['student'], recordingConsent }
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
  notifications = [],
}: {
  tutors?: ReturnType<typeof tutor>[]
  students?: User[]
  notifications?: Notification[]
}): Seed {
  return {
    users: [...tutors.map((each) => each.user), ...students],
    tutorProfiles: tutors.map((each) => each.profile),
    notifications,
  }
}
