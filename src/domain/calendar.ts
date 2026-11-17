import type { Weekday } from './tutors'

/** A stretch of a tutor's week, free or booked. Never says who booked it. */
export interface CalendarSlot {
  /** ISO timestamps */
  start: string
  end: string
  status: 'free' | 'booked'
}

export interface CalendarDay {
  /** Local date in the app's time zone, "YYYY-MM-DD". */
  date: string
  weekday: Weekday
  /** In time order. */
  slots: CalendarSlot[]
}

/** One Monday-to-Sunday week of a tutor's Availability calendar. */
export interface CalendarWeek {
  /** The Monday, "YYYY-MM-DD". */
  weekStart: string
  /** Neighbouring weeks within the booking horizon, or null at its edges. */
  previousWeekStart: string | null
  nextWeekStart: string | null
  /** Seven days, Monday first. */
  days: CalendarDay[]
}

export interface CalendarWeekQuery {
  tutorId: string
  /** A Monday, "YYYY-MM-DD". Defaults to the current week. */
  weekStart?: string
}
