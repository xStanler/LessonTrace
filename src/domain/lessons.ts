import type { Level, Subject } from './catalogue'
import type { LessonLength } from './tutors'

/**
 * Where a Lesson stands. A `scheduled` lesson reads as `completed` once its
 * end has passed, unless it was marked otherwise.
 */
export type LessonStatus =
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'late-cancelled'
  | 'no-show'

/** A scheduled occurrence of a lesson between one tutor and one student. */
export interface Lesson {
  id: string
  /** The Booking it belongs to. Seeded lessons may have none. */
  bookingId?: string
  tutorId: string
  studentId: string
  offeringId: string
  levelId: string
  /** ISO timestamp */
  start: string
  length: LessonLength
  /** PLN: the Offering's hourly rate × length / 60. */
  price: number
  status: LessonStatus
  /** Who cancelled it, for cancelled and late-cancelled lessons. */
  cancelledBy?: 'tutor' | 'student'
  /**
   * Whether it was recorded, settled once the lesson has started (e.g. on
   * seeded past lessons). Until then it follows both sides' Recording
   * Consent.
   */
  recorded?: boolean
}

/** A Lesson as its tutor or student sees it, with names resolved. */
export interface LessonView extends Lesson {
  tutorName: string
  studentName: string
  subject: Subject
  level: Level
  /**
   * Whether it will be (or was) recorded: only when both its tutor and
   * student have Recording Consent. Follows consent changes until the lesson
   * starts. Unrecorded lessons get no Lesson Notes or Quiz, at the same price.
   */
  recorded: boolean
}

/**
 * What a student has booked with a tutor once a Lesson Request is approved:
 * a single lesson (a Lesson Series arrives later).
 */
export interface Booking {
  id: string
  kind: 'single'
  tutorId: string
  studentId: string
  /** The Lesson Request whose approval created it. */
  lessonRequestId: string
  /** ISO timestamp. */
  createdAt: string
}
