import type { Level, Subject } from './catalogue'
import type { LessonLength } from './tutors'

/** A qualification a tutor lists on their profile. */
export interface Certificate {
  id: string
  name: string
  issuer: string
  year: number
  /** An image or document URL (a bundled placeholder for seeded data), or null. */
  fileUrl: string | null
}

/** A student's star rating and written opinion of a tutor, one per pair. */
export interface Review {
  id: string
  tutorId: string
  studentId: string
  /** 1–5 */
  stars: number
  text: string | null
  /** ISO timestamps */
  createdAt: string
  updatedAt: string
}

/** One of the session student's own Reviews, with the reviewed tutor's name. */
export interface OwnReview extends Review {
  tutorName: string
}

/** An Offering as shown on the Tutor Profile, with catalogue names resolved. */
export interface TutorProfileOffering {
  id: string
  subject: Subject
  levels: Level[]
  /** PLN per hour. */
  hourlyRate: number
  lengths: LessonLength[]
}

/** A Review as shown publicly on the Tutor Profile. */
export interface TutorProfileReview {
  id: string
  /** The reviewing student's display name. */
  authorName: string
  stars: number
  text: string | null
  /** ISO timestamp of the latest edit. */
  updatedAt: string
}

/** The public Tutor Profile. */
export interface TutorProfile {
  tutorId: string
  name: string
  photoUrl: string | null
  bio: string
  offerings: TutorProfileOffering[]
  certificates: Certificate[]
  /** Newest first. */
  reviews: TutorProfileReview[]
  /** Average Review stars, or null without Reviews. */
  rating: number | null
  /** Lessons the tutor cancelled less than 2 days before the start. */
  lateCancellationCount: number
  /**
   * Whether the session user may send this tutor a Lesson Request:
   * `allowed` for a student, `log-in-first` for a visitor, `students-only`
   * for anyone else.
   */
  lessonRequestAccess: LessonRequestAccess
}

export type LessonRequestAccess = 'allowed' | 'log-in-first' | 'students-only'

/** What a student writes in their Review: 1–5 whole stars and optional text. */
export interface ReviewInput {
  stars: number
  /** Blank text is stored as null. */
  text?: string | null
}

/** Whether the session student may review a tutor, and their Review so far. */
export interface ReviewEligibility {
  /**
   * True once they have a completed Booking with the tutor: a completed
   * single lesson, or a Lesson Series with 5 completed lessons, or cancelled
   * or past its end date,
   * after at least one. Stays true once they have a Review, so they can edit it.
   */
  eligible: boolean
  /** Their Review of this tutor, or null before they write one. */
  review: Review | null
}
