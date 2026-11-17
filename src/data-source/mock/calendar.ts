import {
  addDays,
  addMinutes,
  ceilToQuarterHour,
  localDateOf,
  localToInstant,
  weekdayOf,
} from '@/data-source/localTime'
import type { CalendarSlot, CalendarWeek, CalendarWeekQuery } from '@/domain/calendar'
import { DomainError } from '@/domain/errors'
import type { Lesson } from '@/domain/lessons'
import { bookingHorizonEnd, bookingWeek } from './bookingWindow'
import type { MockState } from './store'

interface Interval {
  start: string
  end: string
}

/** Lessons that occupy the tutor's time; cancelled ones free it again. */
export function occupiesTime(lesson: Lesson): boolean {
  return lesson.status !== 'cancelled' && lesson.status !== 'late-cancelled'
}

/** `window` minus every interval in `taken`, all ISO timestamps. */
function subtract(window: Interval, taken: Interval[]): Interval[] {
  let pieces = [window]
  for (const cut of taken) {
    pieces = pieces.flatMap((piece) => {
      if (cut.end <= piece.start || cut.start >= piece.end) return [piece]
      const left = { start: piece.start, end: cut.start }
      const right = { start: cut.end, end: piece.end }
      return [left, right].filter((each) => each.start < each.end)
    })
  }
  return pieces
}

/** One week of a tutor's calendar, as seen at `now`. */
export function getTutorCalendarWeek(
  state: MockState,
  now: string,
  query: CalendarWeekQuery,
): CalendarWeek {
  const profile = state.tutorProfiles.find((each) => each.tutorId === query.tutorId)
  if (profile === undefined) {
    throw new DomainError('not-found', `No tutor ${query.tutorId}`)
  }

  const week = bookingWeek(now, query.weekStart)
  const { weekStart } = week
  const horizonEnd = bookingHorizonEnd(now)
  // Free time is shown only from now (on the 15-minute grid) to the horizon.
  const shownFrom = ceilToQuarterHour(now)
  const notShown: Interval[] = [
    { start: localToInstant(weekStart, '00:00'), end: shownFrom },
    { start: horizonEnd, end: localToInstant(addDays(weekStart, 7), '00:00') },
  ]

  const booked: Interval[] = state.lessons
    .filter((each) => each.tutorId === query.tutorId && occupiesTime(each))
    .map((each) => ({
      start: addMinutes(each.start, 0),
      end: addMinutes(each.start, each.length),
    }))

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index)
    const weekday = weekdayOf(date)
    const bookedToday = booked.filter((each) => localDateOf(each.start) === date)
    const free = profile.availability
      .filter((window) => window.weekday === weekday)
      .flatMap((window) =>
        subtract(
          {
            start: localToInstant(date, window.start),
            end: localToInstant(date, window.end),
          },
          [...booked, ...notShown],
        ),
      )
    // Only lessons say "booked"; nothing about who booked them leaves here.
    const slots: CalendarSlot[] = [
      ...free.map(({ start, end }) => ({ start, end, status: 'free' as const })),
      ...bookedToday.map(({ start, end }) => ({ start, end, status: 'booked' as const })),
    ].sort((a, b) => a.start.localeCompare(b.start))
    return { date, weekday, slots }
  })

  return { ...week, days }
}
