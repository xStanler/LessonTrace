import type { Level, Subject } from './catalogue'
import type { LessonLength, Weekday } from './tutors'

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
}

/** A Lesson as its tutor or student sees it, with names resolved. */
export interface LessonView extends Lesson {
  tutorName: string
  studentName: string
  subject: Subject
  level: Level
}

interface BookingBase {
  id: string
  tutorId: string
  studentId: string
  /** The Lesson Request whose approval created it. */
  lessonRequestId: string
  /** ISO timestamp. */
  createdAt: string
}

/** A Booking of one lesson. */
export interface SingleLessonBooking extends BookingBase {
  kind: 'single'
}

/**
 * A Lesson Series: a weekly lesson at a fixed weekday and local time from a
 * first date until an end date, or until cancelled. Its lessons are created
 * up to the booking horizon and then on a rolling basis as time passes; a
 * date that clashes with another of the tutor's lessons is skipped.
 */
export interface LessonSeries {
  weekday: Weekday
  /** Local "HH:MM" start time in TIME_ZONE. */
  time: string
  /** Local "YYYY-MM-DD" date of the first lesson. */
  firstDate: string
  /** Local date of the last possible lesson, or null: until cancelled. */
  endDate: string | null
  /** ISO starts of the dates skipped because they clashed, in time order. */
  skippedStarts: string[]
  /** The local date up to which lessons have been created (or skipped). */
  scheduledThrough: string
}

/** A Booking of a weekly Lesson Series. */
export interface LessonSeriesBooking extends BookingBase {
  kind: 'series'
  series: LessonSeries
}

/**
 * What a student has booked with a tutor once a Lesson Request is approved:
 * a single lesson or a Lesson Series.
 */
export type Booking = SingleLessonBooking | LessonSeriesBooking

/** A Lesson Series as its tutor or student sees it, with names resolved. */
export interface LessonSeriesView extends LessonSeriesBooking {
  tutorName: string
  studentName: string
  subject: Subject
  level: Level
  length: LessonLength
  /** PLN per lesson. */
  price: number
  /** The series' scheduled lessons still to come, in time order. */
  upcomingLessons: LessonView[]
}
