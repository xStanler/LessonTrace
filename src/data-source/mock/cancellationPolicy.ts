import { addMinutes } from '@/data-source/localTime'
import type {
  CancellationOption,
  LateCancellationRequest,
  LateCancellationRequestStatus,
} from '@/domain/cancellation'
import type { Lesson } from '@/domain/lessons'
import {
  FREE_CANCELLATION_DAYS,
  NO_SHOW_AFTER_START_MINUTES,
  NO_SHOW_UNTIL_HOURS_AFTER_END,
} from '@/domain/policy'
import type { MockState } from './store'
import type { Role } from '@/domain/tutors'

/**
 * The timing rules of cancellation and No-shows, worked out from the clock on
 * every read. `cancellation.ts` applies them; lesson views use them to say
 * what each side may do now.
 */

/** Cancelling later than this before the start is a Late Cancellation. */
const FREE_CANCELLATION_MINUTES = FREE_CANCELLATION_DAYS * 24 * 60

/** A No-show can be marked this long after the lesson's start. */
const NO_SHOW_AFTER_MINUTES = NO_SHOW_AFTER_START_MINUTES

/** A No-show can be marked until this long after the lesson's end. */
const NO_SHOW_UNTIL_MINUTES_AFTER_END = NO_SHOW_UNTIL_HOURS_AFTER_END * 60

export type Side = Role

/** Which side of `lesson` the session user is on, or null for anyone else. */
export function sessionSideOf(
  state: MockState,
  lesson: Pick<Lesson, 'tutorId' | 'studentId'>,
): Side | null {
  const user = state.users.find((each) => each.id === state.sessionUserId)
  if (user === undefined) return null
  if (user.roles.includes('tutor') && lesson.tutorId === user.id) return 'tutor'
  if (user.roles.includes('student') && lesson.studentId === user.id) return 'student'
  return null
}

/** Whether `lesson` is scheduled and hasn't started at `now`. */
export function isCancellable(lesson: Lesson, now: string): boolean {
  return lesson.status === 'scheduled' && now < lesson.start
}

/** Whether `lesson` starts more than 2 days after `now`. */
export function isFreeToCancel(lesson: Lesson, now: string): boolean {
  return addMinutes(now, FREE_CANCELLATION_MINUTES) < lesson.start
}

/**
 * Why a No-show can't be marked on a scheduled `lesson` at `now`, or null
 * when it can: from 15 minutes after its start until 24 hours after its end,
 * and not once the student has submitted its Quiz.
 */
export function noShowProblem(
  state: MockState,
  lesson: Lesson,
  now: string,
): 'no-show-too-early' | 'no-show-window-closed' | 'no-show-after-quiz' | null {
  if (now < addMinutes(lesson.start, NO_SHOW_AFTER_MINUTES)) return 'no-show-too-early'
  if (addMinutes(lesson.start, lesson.length + NO_SHOW_UNTIL_MINUTES_AFTER_END) < now) {
    return 'no-show-window-closed'
  }
  if (state.quizResults.some((each) => each.lessonId === lesson.id)) return 'no-show-after-quiz'
  return null
}

/**
 * A late-cancellation request's status at `now`: a pending one lapses once
 * its lesson has started or is no longer scheduled.
 */
export function lateCancellationStatusAt(
  state: MockState,
  now: string,
  request: LateCancellationRequest,
): LateCancellationRequestStatus {
  if (request.status !== 'pending') return request.status
  const lesson = state.lessons.find((each) => each.id === request.lessonId)
  return lesson !== undefined && isCancellable(lesson, now) ? 'pending' : 'lapsed'
}

/** Whether `lesson` has a late-cancellation request pending at `now`. */
export function hasPendingLateCancellation(state: MockState, now: string, lesson: Lesson): boolean {
  return state.lateCancellationRequests.some(
    (each) => each.lessonId === lesson.id && lateCancellationStatusAt(state, now, each) === 'pending',
  )
}

/** How the session user may cancel `lesson` at `now`, if at all. */
export function cancellationOptionFor(
  state: MockState,
  now: string,
  lesson: Lesson,
): CancellationOption | null {
  const side = sessionSideOf(state, lesson)
  if (side === null || !isCancellable(lesson, now)) return null
  if (isFreeToCancel(lesson, now)) return 'cancel'
  if (side === 'tutor') return 'late-cancel'
  return hasPendingLateCancellation(state, now, lesson) ? null : 'request-late-cancellation'
}

/** Whether the session user may mark `lesson` a No-show at `now`. */
export function canMarkNoShow(state: MockState, now: string, lesson: Lesson): boolean {
  return (
    sessionSideOf(state, lesson) === 'tutor' &&
    lesson.status === 'scheduled' &&
    noShowProblem(state, lesson, now) === null
  )
}
