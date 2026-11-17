import type { Level, Subject } from './catalogue'
import type { Booking, LessonView } from './lessons'
import type { LessonLength, Role, Weekday } from './tutors'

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
  from: Role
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
  /**
   * ISO timestamp of the (first) lesson's start: the student's choice, or
   * once they accept a Counter-proposal, its start.
   */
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
  /**
   * When the request expires unless answered: the earlier of creation +
   * 48 h and the lesson start − 2 days. A Counter-proposal resets it to 48 h
   * from sending (capped at 2 days before the proposed lesson), and declining
   * one to 48 h from declining (capped at 2 days before the original lesson).
   */
  expiresAt: string
  /**
   * For a Lesson Series request: the weekly pattern, which starts with the
   * lesson at `start`. Left out for a one-time lesson.
   */
  series?: LessonSeriesPattern
  /** The tutor's Counter-proposal, once one was sent. */
  counterProposal?: CounterProposal
}

/**
 * A tutor's reply to a Lesson Request suggesting a different slot, which the
 * student accepts or declines. Its optional message is attached to the
 * request's `messages`.
 */
export interface CounterProposal {
  /** ISO timestamp of the proposed (first) lesson's start. */
  start: string
  /** For a Lesson Series request: the weekly pattern from the proposed start. */
  series?: LessonSeriesPattern
  /** ISO timestamp. */
  sentAt: string
}

/** What a tutor sends as a Counter-proposal. */
export interface CounterProposalInput {
  /**
   * ISO timestamp on the 15-minute grid, at least 3 days and at most 8
   * weeks ahead, clear of the tutor's scheduled lessons. It need not fall
   * inside Availability.
   */
  start: string
  message?: string
}

/** The weekly pattern a Lesson Series request asks for. */
export interface LessonSeriesPattern {
  /** The first lesson's weekday, in TIME_ZONE. */
  weekday: Weekday
  /** The first lesson's local "HH:MM" start time. */
  time: string
  /** The first lesson's local date, "YYYY-MM-DD". */
  firstDate: string
  /** The local date of the last possible lesson, or null: until cancelled. */
  endDate: string | null
}

/**
 * What a student sends to request a one-time lesson, or with `series` a
 * weekly Lesson Series whose first lesson is at `start`.
 */
export interface CreateLessonRequestInput {
  tutorId: string
  offeringId: string
  levelId: string
  length: LessonLength
  /** ISO timestamp, on the 15-minute grid inside an Availability window. */
  start: string
  message?: string
  /**
   * Ask for a weekly Lesson Series ending on `endDate` (a local
   * "YYYY-MM-DD" date, on or after the first lesson's), or with
   * `endDate: null` until cancelled.
   */
  series?: { endDate: string | null }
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
  /**
   * For a pending Lesson Series request: the starts of its dates that clash
   * with the tutor's scheduled lessons, which approving would skip. Up to
   * the end date, or the booking horizon for a series until cancelled.
   */
  clashingStarts?: string[]
  /** What the session user may do with it now. */
  actions: LessonRequestActions
}

/**
 * What the session user may do with a Lesson Request now: its tutor
 * approves or declines it while pending or counter-declined, and sends a
 * Counter-proposal while pending; its student withdraws it while pending,
 * and accepts or declines an open Counter-proposal.
 */
export interface LessonRequestActions {
  approve: boolean
  decline: boolean
  counterPropose: boolean
  withdraw: boolean
  acceptCounterProposal: boolean
  declineCounterProposal: boolean
}

/** What approving a Lesson Request created. */
export interface LessonRequestApproval {
  request: LessonRequestView
  booking: Booking
  /** The Booking's scheduled lessons, in time order. */
  lessons: LessonView[]
  /**
   * For a Lesson Series: the starts skipped because they clashed with the
   * tutor's lessons. Empty for a one-time lesson.
   */
  skippedStarts: string[]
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
