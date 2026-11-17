import { addMinutes, localDateOf, localTimeOf, localToInstant, weekdayOf } from '@/data-source/localTime'
import type { SeedTutorProfile } from '@/data-source/seed'
import type { DomainErrorCode } from '@/domain/errors'
import { MINIMUM_NOTICE_DAYS } from '@/domain/policy'
import type { LessonLength, Role } from '@/domain/tutors'
import { bookingHorizonEnd } from './bookingWindow'
import { occupiesTime } from './calendar'
import type { MockState } from './store'

/** Lesson Requests must be sent at least this long before the lesson. */
const MINIMUM_NOTICE_MINUTES = MINIMUM_NOTICE_DAYS * 24 * 60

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

  if (!insideBookingWindow(now, start)) return 'outside-booking-window'

  if (!isOnGrid(start) || !fitsAvailability(profile, start, length)) return 'slot-unavailable'

  return overlapsScheduledLesson(state, tutorId, start, length) ? 'slot-unavailable' : null
}

/**
 * Why a tutor can't propose a lesson of `length` minutes at `start` in a
 * Counter-proposal, or null when they can: a tutor's proposed slot (see
 * `proposedSlotProblem`, so it need not fall inside Availability) that also
 * keeps a Lesson Request's minimum notice, unlike a Reschedule Proposal.
 */
export function counterProposalSlotProblem(
  state: MockState,
  now: string,
  tutorId: string,
  start: string,
  length: LessonLength,
): DomainErrorCode | null {
  if (!insideBookingWindow(now, start)) return 'outside-booking-window'
  return proposedSlotProblem(state, now, { tutorId, start, length, proposedBy: 'tutor' })
}

/** Whether `start` is at least 3 days and at most 8 weeks after `now`. */
function insideBookingWindow(now: string, start: string): boolean {
  return start >= addMinutes(now, MINIMUM_NOTICE_MINUTES) && start <= bookingHorizonEnd(now)
}

/** Whether `start` (ISO) sits on the 15-minute grid in Warsaw time. */
function isOnGrid(start: string): boolean {
  const date = localDateOf(start)
  const time = localTimeOf(start)
  return Number(time.slice(3)) % 15 === 0 && localToInstant(date, time) === start
}

/** Whether a lesson of `length` minutes at `start` fits wholly inside one Availability window. */
function fitsAvailability(profile: SeedTutorProfile, start: string, length: LessonLength): boolean {
  const date = localDateOf(start)
  const end = addMinutes(start, length)
  const weekday = weekdayOf(date)
  return profile.availability.some(
    (window) =>
      window.weekday === weekday &&
      localToInstant(date, window.start) <= start &&
      end <= localToInstant(date, window.end),
  )
}

/**
 * Why a lesson of `length` minutes can't be moved to `start` by a Reschedule
 * Proposal from `proposedBy`, seen at `now`, or null when it can. The time
 * sits on the 15-minute grid, after now and within the booking horizon (no
 * minimum notice), and overlaps none of the tutor's scheduled lessons except
 * the one being moved (`movingLessonId`). A student's choice must also fit
 * inside an Availability window.
 */
export function proposedSlotProblem(
  state: MockState,
  now: string,
  proposal: {
    tutorId: string
    start: string
    length: LessonLength
    proposedBy: Role
    movingLessonId?: string
  },
): DomainErrorCode | null {
  const { tutorId, start, length, proposedBy, movingLessonId } = proposal
  const profile = state.tutorProfiles.find((each) => each.tutorId === tutorId)
  if (profile === undefined) return 'not-found'
  if (start <= now || start > bookingHorizonEnd(now)) return 'outside-reschedule-window'
  if (!isOnGrid(start)) return 'slot-unavailable'
  if (proposedBy === 'student' && !fitsAvailability(profile, start, length)) return 'slot-unavailable'
  return overlapsScheduledLesson(state, tutorId, start, length, movingLessonId)
    ? 'slot-unavailable'
    : null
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
 * tutor's lessons that still occupy their time, other than `exceptLessonId`.
 */
export function overlapsScheduledLesson(
  state: MockState,
  tutorId: string,
  start: string,
  length: LessonLength,
  exceptLessonId?: string,
): boolean {
  const end = addMinutes(start, length)
  return state.lessons.some(
    (lesson) =>
      lesson.tutorId === tutorId &&
      lesson.id !== exceptLessonId &&
      occupiesTime(lesson) &&
      addMinutes(lesson.start, 0) < end &&
      start < addMinutes(lesson.start, lesson.length),
  )
}
