import type { Notification } from '@/domain/notifications'
import type { AvailabilityWindow, Offering, User } from '@/domain/tutors'

/** A tutor's own data, keyed by the tutor's user id. */
export interface SeedTutorProfile {
  tutorId: string
  bio: string
  /** Stored but not enforced while vetting is switched off. */
  approved: boolean
  offerings: Offering[]
  availability: AvailabilityWindow[]
}

/**
 * The starting data a DataSource is created with, in implementation-neutral
 * terms. The app passes the demo seed; tests pass small explicit fixtures.
 * Later slices extend this type (lessons, requests, Reviews…) rather than
 * adding another mechanism.
 */
export interface Seed {
  users: User[]
  tutorProfiles: SeedTutorProfile[]
  notifications?: Notification[]
}

/**
 * A Seed, or a way to build one for a given "now" (an ISO timestamp), so
 * dates stay current when the demo data is reset later.
 */
export type SeedSource = Seed | ((nowIso: string) => Seed)

export const emptySeed: Seed = { users: [], tutorProfiles: [] }
