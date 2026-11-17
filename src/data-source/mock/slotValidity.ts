import { addMinutes, localDateOf, localTimeOf, localToInstant, weekdayOf } from '@/data-source/localTime'
import type { DomainErrorCode } from '@/domain/errors'
import type { LessonLength } from '@/domain/tutors'
import { bookingHorizonEnd } from './bookingWindow'
import { occupiesTime } from './calendar'
import type { MockState } from './store'

/** Lesson Requests must be sent at least this long before the lesson. */
const MINIMUM_NOTICE_MINUTES = 3 * 24 * 60

/**
 * Why a lesson of `length` minutes can't be requested at `start` (an ISO
 * timestamp) with this tutor, seen at `now`, or null when it can. A valid
 * slot sits on the 15-minute grid in Warsaw time, fits wholly inside one
 * Availability window and overlaps none of the tutor's scheduled lessons.
 * Pending requests never block it. It must also be at least 3 days and at
 * most 8 weeks ahead.
 */
export function slotProblem(
  state: MockState,
  now: string,
  tutorId: string,
  start: string,
  length: LessonLength,
): DomainErrorCode | null {
  const profile = state.tutorProfiles.find((each) => each.tutorId === tutorId)
  if (profile === undefined) return 'not-found'

  const problem = timeProblem(now, start)
  if (problem !== null) return problem

  const date = localDateOf(start)
  const end = addMinutes(start, length)
  const weekday = weekdayOf(date)
  const insideWindow = profile.availability.some(
    (window) =>
      window.weekday === weekday &&
      localToInstant(date, window.start) <= start &&
      end <= localToInstant(date, window.end),
  )
  if (!insideWindow) return 'slot-unavailable'

  return overlapsScheduledLesson(state, tutorId, start, length) ? 'slot-unavailable' : null
}

/**
 * Why a tutor can't propose a lesson of `length` minutes at `start` in a
 * Counter-proposal, or null when they can. Like `slotProblem`, but the slot
 * need not fall inside the tutor's Availability.
 */
export function counterProposalSlotProblem(
  state: MockState,
  now: string,
  tutorId: string,
  start: string,
  length: LessonLength,
): DomainErrorCode | null {
  return (
    timeProblem(now, start) ??
    (overlapsScheduledLesson(state, tutorId, start, length) ? 'slot-unavailable' : null)
  )
}

/**
 * Why `start` can't be requested at `now` regardless of the tutor: it must
 * be at least 3 days and at most 8 weeks ahead, on the 15-minute grid in
 * Warsaw time.
 */
function timeProblem(now: string, start: string): DomainErrorCode | null {
  if (start < addMinutes(now, MINIMUM_NOTICE_MINUTES) || start > bookingHorizonEnd(now)) {
    return 'outside-booking-window'
  }
  const date = localDateOf(start)
  const time = localTimeOf(start)
  const onGrid = Number(time.slice(3)) % 15 === 0 && localToInstant(date, time) === start
  return onGrid ? null : 'slot-unavailable'
}

/** Whether two lessons, each a start (ISO) and a length in minutes, overlap. */
export function lessonTimesOverlap(
  a: { start: string; length: number },
  b: { start: string; length: number },
): boolean {
  return a.start < addMinutes(b.start, b.length) && b.start < addMinutes(a.start, a.length)
}

/**
 * Whether a lesson of `length` minutes at `start` would overlap one of the
 * tutor's lessons that still occupy their time.
 */
export function overlapsScheduledLesson(
  state: MockState,
  tutorId: string,
  start: string,
  length: LessonLength,
): boolean {
  const end = addMinutes(start, length)
  return state.lessons.some(
    (lesson) =>
      lesson.tutorId === tutorId &&
      occupiesTime(lesson) &&
      addMinutes(lesson.start, 0) < end &&
      start < addMinutes(lesson.start, lesson.length),
  )
}
