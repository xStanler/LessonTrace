import { addDays, addMinutes, localDateOf, mondayOf } from '@/data-source/localTime'
import { DomainError } from '@/domain/errors'

/** One-time lessons, and the first lesson of a series, start within 8 weeks. */
export const BOOKING_HORIZON_WEEKS = 8

/** The latest instant a lesson may start, seen at `now`. */
export function bookingHorizonEnd(now: string): string {
  return addMinutes(now, BOOKING_HORIZON_WEEKS * 7 * 24 * 60)
}

/** A Monday-to-Sunday week inside the booking window, with its neighbours. */
export interface BookingWeek {
  weekStart: string
  previousWeekStart: string | null
  nextWeekStart: string | null
}

/**
 * The week containing `requested` (a "YYYY-MM-DD" date; the current week
 * when left out), which must lie between the current week and the week the
 * booking horizon ends in. Throws `outside-booking-window` otherwise.
 */
export function bookingWeek(now: string, requested: string | undefined): BookingWeek {
  const firstWeek = mondayOf(localDateOf(now))
  const lastWeek = mondayOf(localDateOf(bookingHorizonEnd(now)))
  const date = requested ?? firstWeek
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new DomainError('outside-booking-window', `Not a date: ${date}`)
  }
  const weekStart = mondayOf(date)
  if (weekStart < firstWeek || weekStart > lastWeek) {
    throw new DomainError('outside-booking-window', `Week ${weekStart} is outside the booking window`)
  }
  return {
    weekStart,
    previousWeekStart: weekStart > firstWeek ? addDays(weekStart, -7) : null,
    nextWeekStart: weekStart < lastWeek ? addDays(weekStart, 7) : null,
  }
}
