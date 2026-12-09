import type { LateCancellationRequest } from '@/domain/cancellation'
import type { LessonNotes, QuizAnswers, QuizQuestionWithAnswer } from '@/domain/lessonNotes'
import type { Booking, Lesson } from '@/domain/lessons'
import type { Notification } from '@/domain/notifications'
import type { Certificate, Review } from '@/domain/profiles'
import type { LessonRequest } from '@/domain/requests'
import type { RescheduleProposal } from '@/domain/reschedule'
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

/** The Lesson Notes of one past recorded lesson. */
export interface SeedLessonNotes {
  lessonId: string
  notes: LessonNotes
}

/** The Quiz of one past recorded lesson, with the correct answers. */
export interface SeedQuiz {
  lessonId: string
  questions: QuizQuestionWithAnswer[]
}

/** A student's submitted answers to a lesson's Quiz; grading is worked out on read. */
export interface SeedQuizResult {
  lessonId: string
  /** ISO timestamp. */
  submittedAt: string
  answers: QuizAnswers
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
  lateCancellationRequests?: LateCancellationRequest[]
  rescheduleProposals?: RescheduleProposal[]
  notifications?: Notification[]
  /** Static mock Lesson Notes for past recorded lessons. */
  lessonNotes?: SeedLessonNotes[]
  /** Static mock Quizzes for past recorded lessons. */
  quizzes?: SeedQuiz[]
  /** Quizzes the student has already taken. */
  quizResults?: SeedQuizResult[]
  /**
   * The demo personas the "log in as…" picker offers, in this order. Leave
   * out to offer every user. Other users (e.g. the authors of seeded
   * Reviews) stay in the data but aren't offered.
   */
  demoUserIds?: string[]
  /**
   * Log-in details for some users. Every user left out gets an e-mail made
   * from their name and the demo password (see demoAccounts.ts).
   */
  accounts?: SeedAccount[]
}

/** A user's log-in: an e-mail and a password hash, never the password itself. */
export interface SeedAccount {
  userId: string
  email: string
  passwordHash: string
}

/**
 * A Seed, or a way to build one for a given "now" (an ISO timestamp), so
 * dates stay current when the demo data is reset later.
 */
export type SeedSource = Seed | ((nowIso: string) => Seed)

export const emptySeed: Seed = { users: [], tutorProfiles: [] }
