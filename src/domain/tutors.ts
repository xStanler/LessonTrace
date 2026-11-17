import type { Subject } from './catalogue'

export type Role = 'tutor' | 'student'

/** Anyone using LessonTrace. The model allows several roles per user. */
export interface User {
  id: string
  name: string
  /** An image URL (a data URI for seeded users), or null when not set. */
  photoUrl: string | null
  roles: Role[]
  recordingConsent: boolean
}

/** The lesson lengths, in minutes, an Offering can allow. */
export const LESSON_LENGTHS = [45, 60, 90, 120] as const
export type LessonLength = (typeof LESSON_LENGTHS)[number]

/** What a tutor teaches and on what terms. */
export interface Offering {
  id: string
  subjectId: string
  /** One or more Level ids. */
  levelIds: string[]
  /** PLN per hour. */
  hourlyRate: number
  /** A non-empty subset of LESSON_LENGTHS. */
  lengths: LessonLength[]
}

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7

/** A recurring weekly Availability window, in Europe/Warsaw local time. */
export interface AvailabilityWindow {
  id: string
  weekday: Weekday
  /** "HH:MM" */
  start: string
  /** "HH:MM", after start on the same day. */
  end: string
}

export type TutorSort = 'price-asc' | 'price-desc' | 'rating-desc'

export interface TutorSearchQuery {
  subjectId?: string
  levelId?: string
  /** Inclusive bounds on the matching Offering's hourly rate (PLN). */
  minHourlyRate?: number
  maxHourlyRate?: number
  /** Defaults to 'price-asc'. */
  sort?: TutorSort
}

/** One search result card. */
export interface TutorSearchResult {
  tutorId: string
  name: string
  photoUrl: string
  /** Every Subject the tutor teaches, in catalogue order. */
  subjects: Subject[]
  /** The lowest hourly rate among the Offerings matching the query. */
  hourlyRate: number
  /**
   * True when the price is a lower bound ("od 80 zł/h"): the query leaves
   * Subject or Level open, or several matching Offerings differ in rate.
   */
  hourlyRateIsFrom: boolean
  /** Average Review stars, or null without Reviews. */
  rating: number | null
  reviewCount: number
}
