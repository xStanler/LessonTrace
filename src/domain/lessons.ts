import type { LessonLength } from './tutors'

export type LessonStatus =
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'late-cancelled'
  | 'no-show'

/** A scheduled occurrence of a lesson between one tutor and one student. */
export interface Lesson {
  id: string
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
}
