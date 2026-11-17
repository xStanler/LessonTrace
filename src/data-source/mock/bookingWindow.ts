import { addMinutes } from '@/data-source/localTime'

/** One-time lessons, and the first lesson of a series, start within 8 weeks. */
export const BOOKING_HORIZON_WEEKS = 8

/** The latest instant a lesson may start, seen at `now`. */
export function bookingHorizonEnd(now: string): string {
  return addMinutes(now, BOOKING_HORIZON_WEEKS * 7 * 24 * 60)
}
