import type { Seed, SeedTutorProfile } from '@/data-source/seed'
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

/** Combines fixture parts into a Seed. */
export function seedWith({
  tutors = [],
}: {
  tutors?: ReturnType<typeof tutor>[]
}): Seed {
  return {
    users: tutors.map((each) => each.user),
    tutorProfiles: tutors.map((each) => each.profile),
  }
}
