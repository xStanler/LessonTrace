import type { Level, Subject } from './catalogue'
import type { Booking, LessonView } from './lessons'
import type { LessonLength, Weekday } from './tutors'

/**
 * Where a Lesson Request is in its lifecycle (spec): `pending` →
 * `approved` | `declined` | `countered` | `withdrawn` | `expired`, and from
 * `countered` on to `approved` or `counter-declined`.
 */
export type LessonRequestStatus =
  | 'pending'
  | 'approved'
  | 'declined'
  | 'countered'
  | 'counter-declined'
  | 'withdrawn'
  | 'expired'

/**
 * A message attached to a Lesson Request after it was sent, e.g. the tutor's
 * note when declining. There is no general chat.
 */
export interface LessonRequestMessage {
  from: 'student' | 'tutor'
  text: string
  /** ISO timestamp. */
  sentAt: string
}

/** A student's proposal for a lesson time with a tutor. */
export interface LessonRequest {
  id: string
  studentId: string
  tutorId: string
  offeringId: string
  levelId: string
  length: LessonLength
  /** ISO timestamp of the (first) lesson's start. */
  start: string
  /** PLN: the Offering's hourly rate × length / 60. */
  price: number
  /** The student's optional message to the tutor. */
  message: string | null
  /** Messages attached later, oldest first. */
  messages: LessonRequestMessage[]
  status: LessonRequestStatus
  /** ISO timestamps. */
  createdAt: string
  /** The earlier of creation + 48 h and the lesson start − 2 days. */
  expiresAt: string
}

/** What a student sends to request a one-time lesson. */
export interface CreateLessonRequestInput {
  tutorId: string
  offeringId: string
  levelId: string
  length: LessonLength
  /** ISO timestamp, on the 15-minute grid inside an Availability window. */
  start: string
  message?: string
}

/** A Lesson Request as either side sees it, with names resolved. */
export interface LessonRequestView extends LessonRequest {
  tutorName: string
  studentName: string
  subject: Subject
  level: Level
  /**
   * Whether its lesson would be recorded as things stand: only when both
   * sides have Recording Consent. Otherwise there will be no Lesson Notes or
   * Quiz, at the same price.
   */
  recorded: boolean
}

/** What approving a Lesson Request created. */
export interface LessonRequestApproval {
  request: LessonRequestView
  booking: Booking
  /** The Booking's scheduled lessons, in time order. */
  lessons: LessonView[]
}

export interface RequestableStartsQuery {
  tutorId: string
  length: LessonLength
  /** A Monday, "YYYY-MM-DD". Defaults to the current week. */
  weekStart?: string
}

/** One day's start times a Lesson Request could be sent for. */
export interface RequestableStartsDay {
  /** Local date, "YYYY-MM-DD". */
  date: string
  weekday: Weekday
  /** ISO timestamps, in time order. */
  starts: string[]
}

/** One Monday-to-Sunday week of requestable start times. */
export interface RequestableStartsWeek {
  weekStart: string
  previousWeekStart: string | null
  nextWeekStart: string | null
  days: RequestableStartsDay[]
}

/** Price of a lesson: the hourly rate (PLN) scaled to the length. */
export function lessonPrice(hourlyRate: number, length: LessonLength): number {
  return (hourlyRate * length) / 60
}
