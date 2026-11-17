import { addDays, localDateOf, localTimeOf, localToInstant, weekdayOf } from '@/data-source/localTime'
import { DomainError } from '@/domain/errors'
import type {
  Lesson,
  LessonSeries,
  LessonSeriesBooking,
  LessonSeriesStatus,
  LessonSeriesView,
} from '@/domain/lessons'
import type { LessonRequest, LessonSeriesPattern } from '@/domain/requests'
import { requireSessionUser } from './actor'
import { bookingHorizonEnd } from './bookingWindow'
import { lessonViewOf } from './lessons'
import { namesOf } from './names'
import { nextId } from './sequentialId'
import { overlapsScheduledLesson } from './slotValidity'
import type { MockState } from './store'

/**
 * Lesson Series rules: the weekly pattern a series request asks for, its
 * dates, the clashes approving it would skip, and the creation of its
 * lessons. A series with an end date gets all its lessons when approved; one
 * until cancelled gets them up to the booking horizon, and more on a rolling
 * basis as time passes (see `topUpLessonSeries`).
 */

/** Whether `date` is a real "YYYY-MM-DD" calendar date. */
function isDate(date: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && addDays(date, 0) === date
}

/**
 * The weekly pattern of a series whose first lesson starts at `start`,
 * ending on `endDate` (a local date on or after the first one) or, when
 * null, until cancelled. Rejects any other end date with
 * `invalid-series-end-date`.
 */
export function seriesPatternOf(start: string, endDate: string | null): LessonSeriesPattern {
  const firstDate = localDateOf(start)
  if (endDate !== null && (!isDate(endDate) || endDate < firstDate)) {
    throw new DomainError('invalid-series-end-date', `Not an end date for a series from ${firstDate}: ${endDate}`)
  }
  return { weekday: weekdayOf(firstDate), time: localTimeOf(start), firstDate, endDate }
}

interface SeriesDate {
  /** Local "YYYY-MM-DD". */
  date: string
  /** ISO start of that date's lesson. */
  start: string
}

/**
 * The series' weekly dates from `fromDate` (on the series' weekday) through
 * its end date or, for a series until cancelled, while they start within the
 * booking horizon seen at `now`.
 */
function seriesDates(pattern: LessonSeriesPattern, fromDate: string, now: string): SeriesDate[] {
  const horizonEnd = bookingHorizonEnd(now)
  const dates: SeriesDate[] = []
  for (let date = fromDate; pattern.endDate === null || date <= pattern.endDate; date = addDays(date, 7)) {
    const start = localToInstant(date, pattern.time)
    if (pattern.endDate === null && start > horizonEnd) break
    dates.push({ date, start })
  }
  return dates
}

/**
 * The starts of a series request's dates, from its first lesson, that clash
 * with the tutor's scheduled lessons: approving it would skip them.
 */
export function clashingStartsOf(state: MockState, now: string, request: LessonRequest): string[] {
  if (request.series === undefined) return []
  return seriesDates(request.series, request.series.firstDate, now)
    .filter(({ start }) => overlapsScheduledLesson(state, request.tutorId, start, request.length))
    .map(({ start }) => start)
}

/**
 * Every start a pending request asks for: its one lesson, or each date of a
 * series (up to the horizon for one until cancelled).
 */
export function requestedStartsOf(request: LessonRequest, now: string): string[] {
  if (request.series === undefined) return [request.start]
  return seriesDates(request.series, request.series.firstDate, now).map(({ start }) => start)
}

/**
 * Creates the series Booking's lessons on its dates from `fromDate`,
 * skipping (and recording) any that clash with the tutor's lessons.
 */
function scheduleSeriesDates(
  state: MockState,
  now: string,
  booking: LessonSeriesBooking,
  request: LessonRequest,
  fromDate: string,
): { state: MockState; booking: LessonSeriesBooking; lessons: Lesson[]; skippedStarts: string[] } {
  const series: LessonSeries = booking.series
  const lessons: Lesson[] = []
  const skippedStarts: string[] = []
  let scheduledThrough = series.scheduledThrough
  let current = state
  for (const { date, start } of seriesDates(series, fromDate, now)) {
    scheduledThrough = date
    if (overlapsScheduledLesson(current, booking.tutorId, start, request.length)) {
      skippedStarts.push(start)
      continue
    }
    const lesson: Lesson = {
      id: nextId('lesson', current.lessons),
      bookingId: booking.id,
      tutorId: booking.tutorId,
      studentId: booking.studentId,
      offeringId: request.offeringId,
      levelId: request.levelId,
      start,
      length: request.length,
      price: request.price,
      status: 'scheduled',
    }
    lessons.push(lesson)
    current = { ...current, lessons: [...current.lessons, lesson] }
  }
  const updated: LessonSeriesBooking = {
    ...booking,
    series: { ...series, skippedStarts: [...series.skippedStarts, ...skippedStarts], scheduledThrough },
  }
  return {
    state: {
      ...current,
      bookings: current.bookings.some((each) => each.id === booking.id)
        ? current.bookings.map((each) => (each.id === booking.id ? updated : each))
        : [...current.bookings, updated],
    },
    booking: updated,
    lessons,
    skippedStarts,
  }
}

/**
 * Books an approved series request: a series Booking with a lesson on each
 * of its dates (up to the horizon for one until cancelled), skipping those
 * that clash. Rejects with `slot-unavailable` when every date clashes.
 */
export function bookLessonSeries(
  state: MockState,
  now: string,
  request: LessonRequest,
): { state: MockState; booking: LessonSeriesBooking; lessons: Lesson[]; skippedStarts: string[] } {
  if (request.series === undefined) throw new Error(`${request.id} is not a series request`)
  const pattern = request.series
  const booking: LessonSeriesBooking = {
    id: nextId('booking', state.bookings),
    kind: 'series',
    tutorId: request.tutorId,
    studentId: request.studentId,
    lessonRequestId: request.id,
    createdAt: now,
    series: { ...pattern, skippedStarts: [], scheduledThrough: addDays(pattern.firstDate, -7) },
  }
  const booked = scheduleSeriesDates(state, now, booking, request, pattern.firstDate)
  if (booked.lessons.length === 0) {
    throw new DomainError('slot-unavailable', `Every date of ${request.id} clashes with the tutor's lessons`)
  }
  return booked
}

/**
 * A Lesson Series as its tutor or student sees it at `now`, or null when the
 * request it was booked from is missing.
 */
export function lessonSeriesViewOf(
  state: MockState,
  now: string,
  booking: LessonSeriesBooking,
): LessonSeriesView | null {
  const request = state.lessonRequests.find((each) => each.id === booking.lessonRequestId)
  if (request === undefined) return null
  const upcomingLessons = state.lessons
    .filter((each) => each.bookingId === booking.id)
    .map((each) => lessonViewOf(state, now, each))
    .filter((each) => each.status === 'scheduled')
    .sort((a, b) => a.start.localeCompare(b.start))
  const status: LessonSeriesStatus =
    booking.cancelledAt !== undefined
      ? 'cancelled'
      : booking.series.endDate !== null && upcomingLessons.length === 0
        ? 'ended'
        : 'active'
  return {
    ...booking,
    ...namesOf(state, request),
    length: request.length,
    price: request.price,
    status,
    upcomingLessons,
  }
}

/** The session user's Lesson Series as the tutor or the student, by first date. */
export function listLessonSeries(state: MockState, now: string): LessonSeriesView[] {
  const user = requireSessionUser(state)
  return state.bookings
    .filter(
      (each): each is LessonSeriesBooking =>
        each.kind === 'series' &&
        ((user.roles.includes('student') && each.studentId === user.id) ||
          (user.roles.includes('tutor') && each.tutorId === user.id)),
    )
    .flatMap((booking) => lessonSeriesViewOf(state, now, booking) ?? [])
    .sort((a, b) => a.series.firstDate.localeCompare(b.series.firstDate))
}

/**
 * Creates the lessons of series until cancelled whose dates have come within
 * the booking horizon since they were last scheduled. A cancelled series
 * gains no more. Returns `state` itself when there is nothing to add.
 */
export function topUpLessonSeries(state: MockState, now: string): MockState {
  let current = state
  for (const booking of state.bookings) {
    if (booking.kind !== 'series' || booking.cancelledAt !== undefined) continue
    const fromDate = addDays(booking.series.scheduledThrough, 7)
    if (seriesDates(booking.series, fromDate, now).length === 0) continue
    const request = state.lessonRequests.find((each) => each.id === booking.lessonRequestId)
    if (request === undefined) continue
    current = scheduleSeriesDates(current, now, booking, request, fromDate).state
  }
  return current
}
