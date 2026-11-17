import type {
  LateCancellationRequest,
  LateCancellationRequestView,
} from '@/domain/cancellation'
import { DomainError } from '@/domain/errors'
import type { Lesson, LessonSeriesBooking, LessonSeriesView, LessonView } from '@/domain/lessons'
import { requireRole, requireSessionUser } from './actor'
import {
  hasPendingLateCancellation,
  isCancellable,
  isFreeToCancel,
  isNoShowWindowOpen,
  lateCancellationStatusAt,
  sessionSideOf,
  type Side,
} from './cancellationPolicy'
import { lessonSeriesViewOf } from './lessonSeries'
import { lessonViewOf } from './lessons'
import { withNotification } from './notifications'
import { nextId } from './sequentialId'
import type { MockState, MockStore } from './store'

/**
 * Cancellation rules: cancelling a lesson, Late Cancellations and the
 * student's late-cancellation requests, cancelling a whole Lesson Series,
 * and marking a No-show. The timing rules live in `cancellationPolicy.ts`.
 */

/**
 * One of the session user's lessons and which side of it they are on.
 * Anyone else's lesson is reported as not found.
 */
function ownLesson(state: MockState, lessonId: string): { lesson: Lesson; side: Side } {
  requireSessionUser(state)
  const lesson = state.lessons.find((each) => each.id === lessonId)
  const side = lesson === undefined ? null : sessionSideOf(state, lesson)
  if (lesson === undefined || side === null) throw new DomainError('not-found', `No lesson ${lessonId}`)
  return { lesson, side }
}

function otherSideOf(lesson: Lesson, side: Side): string {
  return side === 'tutor' ? lesson.studentId : lesson.tutorId
}

/** Replaces `lesson` in `state` with `changed`. */
function withLesson(state: MockState, changed: Lesson): MockState {
  return {
    ...state,
    lessons: state.lessons.map((each) => (each.id === changed.id ? changed : each)),
  }
}

/**
 * Cancels one of the session user's scheduled lessons before it starts,
 * notifying the other side. More than 2 days ahead either side may; inside
 * the 2 days only the tutor may, as a Late Cancellation.
 */
export function cancelLesson(store: MockStore, now: string, lessonId: string): LessonView {
  const { lesson, side } = ownLesson(store.read(), lessonId)
  if (!isCancellable(lesson, now)) {
    throw new DomainError('lesson-not-cancellable', `Lesson ${lessonId} has started or isn't scheduled`)
  }
  const late = !isFreeToCancel(lesson, now)
  if (late && side === 'student') {
    throw new DomainError('late-cancellation-needs-request', `Lesson ${lessonId} starts within 2 days`)
  }
  const cancelled: Lesson = { ...lesson, status: late ? 'late-cancelled' : 'cancelled', cancelledBy: side }
  const updated = store.update((current) =>
    withNotification(withLesson(current, cancelled), {
      recipientId: otherSideOf(lesson, side),
      type: late ? 'lesson-late-cancelled' : 'lesson-cancelled',
      createdAt: now,
      lessonId: lesson.id,
    }),
  )
  return lessonViewOf(updated, now, cancelled)
}

/**
 * Cancels one of the session user's active Lesson Series, as its tutor or
 * student: its lessons that haven't started yet are removed and it gains no
 * more. Lessons already held stay. Notifies the other side.
 */
export function cancelLessonSeries(store: MockStore, now: string, bookingId: string): LessonSeriesView {
  const state = store.read()
  requireSessionUser(state)
  const booking = state.bookings.find(
    (each): each is LessonSeriesBooking => each.id === bookingId && each.kind === 'series',
  )
  const side = booking === undefined ? null : sessionSideOf(state, booking)
  if (booking === undefined || side === null) {
    throw new DomainError('not-found', `No Lesson Series ${bookingId}`)
  }
  if (lessonSeriesViewOf(state, now, booking)?.status !== 'active') {
    throw new DomainError('lesson-series-not-active', `Lesson Series ${bookingId} has ended or was cancelled`)
  }
  const cancelled: LessonSeriesBooking = { ...booking, cancelledAt: now, cancelledBy: side }
  const isRemoved = (lesson: Lesson) =>
    lesson.bookingId === booking.id && isCancellable(lesson, now)
  const updated = store.update((current) =>
    withNotification(
      {
        ...current,
        bookings: current.bookings.map((each) => (each.id === booking.id ? cancelled : each)),
        lessons: current.lessons.filter((each) => !isRemoved(each)),
      },
      {
        recipientId: side === 'tutor' ? booking.studentId : booking.tutorId,
        type: 'lesson-series-cancelled',
        createdAt: now,
        bookingId: booking.id,
      },
    ),
  )
  const view = lessonSeriesViewOf(updated, now, cancelled)
  if (view === null) throw new Error(`No Lesson Request behind ${bookingId}`)
  return view
}

/**
 * The session tutor marks one of their lessons a No-show, from 15 minutes
 * after its start (also once it has ended). Notifies the student.
 */
export function markNoShow(store: MockStore, now: string, lessonId: string): LessonView {
  const { lesson, side } = ownLesson(store.read(), lessonId)
  if (side !== 'tutor') {
    throw new DomainError('not-allowed-for-role', 'Only the lesson’s tutor marks a No-show')
  }
  if (lesson.status !== 'scheduled') {
    throw new DomainError('lesson-not-scheduled', `Lesson ${lessonId} is ${lesson.status}`)
  }
  if (!isNoShowWindowOpen(lesson, now)) {
    throw new DomainError('no-show-too-early', `Lesson ${lessonId} started less than 15 minutes ago`)
  }
  const marked: Lesson = { ...lesson, status: 'no-show' }
  const updated = store.update((current) =>
    withNotification(withLesson(current, marked), {
      recipientId: lesson.studentId,
      type: 'lesson-marked-no-show',
      createdAt: now,
      lessonId,
    }),
  )
  return lessonViewOf(updated, now, marked)
}

/**
 * A late-cancellation request as either side sees it at `now`, or null once
 * its lesson was removed with its cancelled Lesson Series.
 */
function lateCancellationViewOf(
  state: MockState,
  now: string,
  request: LateCancellationRequest,
): LateCancellationRequestView | null {
  const lesson = state.lessons.find((each) => each.id === request.lessonId)
  if (lesson === undefined) return null
  return {
    ...request,
    status: lateCancellationStatusAt(state, now, request),
    lesson: lessonViewOf(state, now, lesson),
  }
}

/** The view of a request whose lesson is known to be there. */
function existingViewOf(
  state: MockState,
  now: string,
  request: LateCancellationRequest,
): LateCancellationRequestView {
  const view = lateCancellationViewOf(state, now, request)
  if (view === null) throw new Error(`No lesson ${request.lessonId}`)
  return view
}

/**
 * The session student asks the tutor to cancel one of their lessons less
 * than 2 days before it starts, with an optional message.
 */
export function requestLateCancellation(
  store: MockStore,
  now: string,
  lessonId: string,
  message?: string,
): LateCancellationRequestView {
  const state = store.read()
  const { lesson, side } = ownLesson(state, lessonId)
  if (side !== 'student') {
    throw new DomainError('not-allowed-for-role', 'Only the lesson’s student requests a Late Cancellation')
  }
  if (!isCancellable(lesson, now)) {
    throw new DomainError('lesson-not-cancellable', `Lesson ${lessonId} has started or isn't scheduled`)
  }
  if (isFreeToCancel(lesson, now)) {
    throw new DomainError('cancellation-not-late', `Lesson ${lessonId} can still be cancelled freely`)
  }
  if (hasPendingLateCancellation(state, now, lesson)) {
    throw new DomainError('late-cancellation-already-requested', `Lesson ${lessonId} already has one`)
  }
  const text = message?.trim() ?? ''
  const request: LateCancellationRequest = {
    id: nextId('late-cancellation-request', state.lateCancellationRequests),
    lessonId,
    studentId: lesson.studentId,
    tutorId: lesson.tutorId,
    message: text === '' ? null : text,
    messages: [],
    status: 'pending',
    createdAt: now,
  }
  const updated = store.update((current) =>
    withNotification(
      { ...current, lateCancellationRequests: [...current.lateCancellationRequests, request] },
      {
        recipientId: lesson.tutorId,
        type: 'late-cancellation-requested',
        createdAt: now,
        lessonId,
        lateCancellationRequestId: request.id,
      },
    ),
  )
  return existingViewOf(updated, now, request)
}

/** Late-cancellation requests the session user sent or received, newest first. */
export function listLateCancellationRequests(
  state: MockState,
  now: string,
): LateCancellationRequestView[] {
  const user = requireSessionUser(state)
  return state.lateCancellationRequests
    .filter(
      (each) =>
        (user.roles.includes('student') && each.studentId === user.id) ||
        (user.roles.includes('tutor') && each.tutorId === user.id),
    )
    .reverse()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .flatMap((each) => lateCancellationViewOf(state, now, each) ?? [])
}

/**
 * The session tutor's pending late-cancellation request `requestId`. Other
 * tutors' requests are reported as not found.
 */
function lateCancellationToAnswer(
  state: MockState,
  now: string,
  requestId: string,
): LateCancellationRequest {
  const tutor = requireRole(state, 'tutor')
  const request = state.lateCancellationRequests.find(
    (each) => each.id === requestId && each.tutorId === tutor.id,
  )
  if (request === undefined) throw new DomainError('not-found', `No late-cancellation request ${requestId}`)
  if (lateCancellationStatusAt(state, now, request) !== 'pending') {
    throw new DomainError('late-cancellation-request-not-pending', `${requestId} is no longer pending`)
  }
  return request
}

function withLateCancellationRequest(
  state: MockState,
  changed: LateCancellationRequest,
): MockState {
  return {
    ...state,
    lateCancellationRequests: state.lateCancellationRequests.map((each) =>
      each.id === changed.id ? changed : each,
    ),
  }
}

/**
 * The tutor approves a late-cancellation request: the lesson becomes
 * `late-cancelled` by the student, which doesn't count against the tutor.
 */
export function approveLateCancellationRequest(
  store: MockStore,
  now: string,
  requestId: string,
): LateCancellationRequestView {
  const state = store.read()
  const request = lateCancellationToAnswer(state, now, requestId)
  const lesson = state.lessons.find((each) => each.id === request.lessonId)
  if (lesson === undefined) throw new Error(`No lesson ${request.lessonId}`)
  const approved: LateCancellationRequest = { ...request, status: 'approved' }
  const updated = store.update((current) =>
    withNotification(
      withLesson(withLateCancellationRequest(current, approved), {
        ...lesson,
        status: 'late-cancelled',
        cancelledBy: 'student',
      }),
      {
        recipientId: request.studentId,
        type: 'late-cancellation-approved',
        createdAt: now,
        lessonId: lesson.id,
        lateCancellationRequestId: request.id,
      },
    ),
  )
  return existingViewOf(updated, now, approved)
}

/**
 * The tutor declines a late-cancellation request, with an optional message:
 * the lesson stays scheduled.
 */
export function declineLateCancellationRequest(
  store: MockStore,
  now: string,
  requestId: string,
  message?: string,
): LateCancellationRequestView {
  const request = lateCancellationToAnswer(store.read(), now, requestId)
  const text = message?.trim() ?? ''
  const declined: LateCancellationRequest = {
    ...request,
    status: 'declined',
    messages:
      text === '' ? request.messages : [...request.messages, { from: 'tutor', text, sentAt: now }],
  }
  const updated = store.update((current) =>
    withNotification(withLateCancellationRequest(current, declined), {
      recipientId: request.studentId,
      type: 'late-cancellation-declined',
      createdAt: now,
      lessonId: request.lessonId,
      lateCancellationRequestId: request.id,
    }),
  )
  return existingViewOf(updated, now, declined)
}
