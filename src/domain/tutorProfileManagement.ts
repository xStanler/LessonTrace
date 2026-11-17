import type { Certificate } from './profiles'
import type { AvailabilityWindow, Offering } from './tutors'

/** A Tutor's own profile as they edit it in the Tutor Dashboard. */
export interface OwnTutorProfile {
  tutorId: string
  name: string
  photoUrl: string | null
  bio: string
  offerings: Offering[]
  certificates: Certificate[]
  /** In week order: by weekday, then start time. */
  availability: AvailabilityWindow[]
}

/** Photo and bio; only the fields given change. A null photo removes it. */
export interface TutorProfileDetailsInput {
  /** An image URL, typically a data URI of an uploaded file. */
  photoUrl?: string | null
  bio?: string
}

export type OfferingInput = Omit<Offering, 'id'>
export type CertificateInput = Omit<Certificate, 'id'>
export type AvailabilityWindowInput = Omit<AvailabilityWindow, 'id'>
