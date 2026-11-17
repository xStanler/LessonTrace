import type { Booking, Lesson } from '@/domain/lessons'
import type { Notification } from '@/domain/notifications'
import type { Certificate, Review } from '@/domain/profiles'
import type { LessonRequest } from '@/domain/requests'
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

/** A Certificate together with the tutor who lists it. */
export interface SeedCertificate extends Certificate {
  tutorId: string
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
  certificates?: SeedCertificate[]
  reviews?: Review[]
  lessons?: Lesson[]
  bookings?: Booking[]
  lessonRequests?: LessonRequest[]
  notifications?: Notification[]
  /**
   * The demo personas the "log in as…" picker offers, in this order. Leave
   * out to offer every user. Other users (e.g. the authors of seeded
   * Reviews) stay in the data but aren't offered.
   */
  demoUserIds?: string[]
}

/**
 * A Seed, or a way to build one for a given "now" (an ISO timestamp), so
 * dates stay current when the demo data is reset later.
 */
export type SeedSource = Seed | ((nowIso: string) => Seed)

export const emptySeed: Seed = { users: [], tutorProfiles: [] }
