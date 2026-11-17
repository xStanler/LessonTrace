import { addDays, addMinutes, localToInstant, weekdayOf } from '@/data-source/localTime'
import { DomainError } from '@/domain/errors'
import type { Booking, Lesson } from '@/domain/lessons'
import {
  lessonPrice,
  type CreateLessonRequestInput,
  type LessonRequest,
  type LessonRequestApproval,
  type LessonRequestView,
  type RequestableStartsQuery,
  type RequestableStartsWeek,
} from '@/domain/requests'
import { requireRole, requireSessionUser } from './actor'
import { bookingWeek } from './bookingWindow'
import {
  bookLessonSeries,
  clashingStartsOf,
  requestedStartsOf,
  seriesPatternOf,
} from './lessonSeries'
import { lessonViewOf } from './lessons'
import { namesOf } from './names'
import { bothConsent } from './recording'
import { withNotification } from './notifications'
import { nextId } from './sequentialId'
import { lessonTimesOverlap, overlapsScheduledLesson, slotProblem } from './slotValidity'
import type { MockState, MockStore } from './store'

const HOUR = 60

/** The earlier of creation + 48 h and the lesson start − 2 days. */
function expiryOf(createdAt: string, start: string): string {
  const afterCreation = addMinutes(createdAt, 48 * HOUR)
  const beforeLesson = addMinutes(start, -48 * HOUR)
  return afterCreation < beforeLesson ? afterCreation : beforeLesson
}

/**
 * A Lesson Request as either side sees it at `now`; a pending series request
 * also says which of its dates clash with the tutor's lessons.
 */
function viewOf(state: MockState, now: string, request: LessonRequest): LessonRequestView {
  const view: LessonRequestView = {
    ...request,
    ...namesOf(state, request),
    recorded: bothConsent(state, request),
  }
  if (request.series !== undefined && request.status === 'pending') {
    view.clashingStarts = clashingStartsOf(state, now, request)
  }
  return view
}

/**
 * Every start a one-time lesson of `query.length` minutes could be requested
 * at in one week: each 15-minute step of each Availability window that
 * passes the slot rules.
 */
export function getRequestableStarts(
  state: MockState,
  now: string,
  query: RequestableStartsQuery,
): RequestableStartsWeek {
  const profile = state.tutorProfiles.find((each) => each.tutorId === query.tutorId)
  if (profile === undefined) throw new DomainError('not-found', `No tutor ${query.tutorId}`)
  const week = bookingWeek(now, query.weekStart)

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(week.weekStart, index)
    const weekday = weekdayOf(date)
    const starts = profile.availability
      .filter((window) => window.weekday === weekday)
      .flatMap((window) => {
        const candidates: string[] = []
        const end = localToInstant(date, window.end)
        for (
          let start = localToInstant(date, window.start);
          start < end;
          start = addMinutes(start, 15)
        ) {
          candidates.push(start)
        }
        return candidates
      })
      .filter((start) => slotProblem(state, now, query.tutorId, start, query.length) === null)
      .sort()
    return { date, weekday, starts: [...new Set(starts)] }
  })
  return { ...week, days }
}

/** Sends a one-time Lesson Request as the session student. */
export function createLessonRequest(
  store: MockStore,
  now: string,
  input: CreateLessonRequestInput,
): LessonRequestView {
  const state = store.read()
  const student = requireRole(state, 'student')
  const profile = state.tutorProfiles.find((each) => each.tutorId === input.tutorId)
  if (profile === undefined) throw new DomainError('not-found', `No tutor ${input.tutorId}`)
  const offering = profile.offerings.find((each) => each.id === input.offeringId)
  if (offering === undefined) {
    throw new DomainError('invalid-lesson-request', `No Offering ${input.offeringId}`)
  }
  if (!offering.levelIds.includes(input.levelId)) {
    throw new DomainError('invalid-lesson-request', `The Offering has no Level ${input.levelId}`)
  }
  if (!offering.lengths.includes(input.length)) {
    throw new DomainError('invalid-lesson-request', `The Offering has no ${String(input.length)}-minute length`)
  }

  const start = new Date(input.start).toISOString()
  const problem = slotProblem(state, now, input.tutorId, start, input.length)
  if (problem !== null) {
    throw new DomainError(problem, `Can't request a lesson at ${start}`)
  }
  const message = input.message?.trim() ?? ''
  const request: LessonRequest = {
    id: nextId('lesson-request', state.lessonRequests),
    studentId: student.id,
    tutorId: input.tutorId,
    offeringId: offering.id,
    levelId: input.levelId,
    length: input.length,
    start,
    price: lessonPrice(offering.hourlyRate, input.length),
    message: message === '' ? null : message,
    messages: [],
    status: 'pending',
    createdAt: now,
    expiresAt: expiryOf(now, start),
    ...(input.series === undefined ? {} : { series: seriesPatternOf(start, input.series.endDate) }),
  }
  const updated = store.update((current) =>
    withNotification(
      { ...current, lessonRequests: [...current.lessonRequests, request] },
      {
        recipientId: request.tutorId,
        type: 'lesson-request-received',
        createdAt: now,
        lessonRequestId: request.id,
      },
    ),
  )
  return viewOf(updated, now, request)
}

/** Requests the session user sent as a student or received as a tutor. */
export function listLessonRequests(state: MockState, now: string): LessonRequestView[] {
  const user = requireSessionUser(state)
  // Newest first; requests sent at the same instant keep their reverse order.
  return state.lessonRequests
    .filter(
      (each) =>
        (user.roles.includes('student') && each.studentId === user.id) ||
        (user.roles.includes('tutor') && each.tutorId === user.id),
    )
    .reverse()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((each) => viewOf(state, now, each))
}

/**
 * The session tutor's pending Lesson Request `requestId`. Other tutors'
 * requests are reported as not found.
 */
function requestToAnswer(state: MockState, requestId: string): LessonRequest {
  const tutor = requireRole(state, 'tutor')
  const request = state.lessonRequests.find(
    (each) => each.id === requestId && each.tutorId === tutor.id,
  )
  if (request === undefined) throw new DomainError('not-found', `No Lesson Request ${requestId}`)
  if (request.status !== 'pending') {
    throw new DomainError('lesson-request-not-pending', `Lesson Request ${requestId} is ${request.status}`)
  }
  return request
}

/** What booking an approved request adds to the state. */
interface Booked {
  state: MockState
  booking: Booking
  lessons: Lesson[]
  skippedStarts: string[]
}

/**
 * Books an approved one-time request: a single-lesson Booking with its
 * scheduled Lesson. Rejects with `slot-unavailable` when the time is taken.
 */
function bookSingleLesson(state: MockState, now: string, request: LessonRequest): Booked {
  if (overlapsScheduledLesson(state, request.tutorId, request.start, request.length)) {
    throw new DomainError('slot-unavailable', `The tutor already has a lesson at ${request.start}`)
  }
  const booking: Booking = {
    id: nextId('booking', state.bookings),
    kind: 'single',
    tutorId: request.tutorId,
    studentId: request.studentId,
    lessonRequestId: request.id,
    createdAt: now,
  }
  const lesson: Lesson = {
    id: nextId('lesson', state.lessons),
    bookingId: booking.id,
    tutorId: request.tutorId,
    studentId: request.studentId,
    offeringId: request.offeringId,
    levelId: request.levelId,
    start: request.start,
    length: request.length,
    price: request.price,
    status: 'scheduled',
  }
  return {
    state: { ...state, bookings: [...state.bookings, booking], lessons: [...state.lessons, lesson] },
    booking,
    lessons: [lesson],
    skippedStarts: [],
  }
}

/**
 * The other pending requests to the same tutor that lose to `approved` now
 * that it has taken `taken`. A one-time request loses when its lesson
 * overlaps a taken lesson; a series request when its first lesson does, or,
 * when a series was approved, when any of its dates does (a single taken
 * date later on is only a clash its approval would skip).
 */
function competingRequests(
  state: MockState,
  now: string,
  approved: LessonRequest,
  taken: Lesson[],
): LessonRequest[] {
  const overlapsTaken = (start: string, length: number) =>
    taken.some((lesson) => lessonTimesOverlap(lesson, { start, length }))
  return state.lessonRequests.filter((each) => {
    if (each.id === approved.id || each.tutorId !== approved.tutorId || each.status !== 'pending') {
      return false
    }
    const starts =
      approved.series === undefined ? [each.start] : requestedStartsOf(each, now)
    return starts.some((start) => overlapsTaken(start, each.length))
  })
}

/**
 * Approves one of the session tutor's Lesson Requests: it becomes `approved`
 * and its Booking is created, a single lesson or a Lesson Series with its
 * clashing dates skipped.
 */
export function approveLessonRequest(
  store: MockStore,
  now: string,
  requestId: string,
): LessonRequestApproval {
  const state = store.read()
  const request = requestToAnswer(state, requestId)
  const booked =
    request.series === undefined
      ? bookSingleLesson(state, now, request)
      : bookLessonSeries(state, now, request)

  const approved: LessonRequest = { ...request, status: 'approved' }
  const competing = competingRequests(booked.state, now, approved, booked.lessons)
  const competingIds = new Set(competing.map((each) => each.id))
  const withApproval = withNotification(
    {
      ...booked.state,
      lessonRequests: booked.state.lessonRequests.map((each) =>
        each.id === request.id
          ? approved
          : competingIds.has(each.id)
            ? { ...each, status: 'declined' as const }
            : each,
      ),
    },
    {
      recipientId: request.studentId,
      type: 'lesson-request-approved',
      createdAt: now,
      lessonRequestId: request.id,
    },
  )
  const updated = store.update(() =>
    competing.reduce(
      (current, each) =>
        withNotification(current, {
          recipientId: each.studentId,
          type: 'lesson-request-auto-declined',
          createdAt: now,
          lessonRequestId: each.id,
        }),
      withApproval,
    ),
  )
  return {
    request: viewOf(updated, now, approved),
    booking: booked.booking,
    lessons: booked.lessons.map((each) => lessonViewOf(updated, now, each)),
    skippedStarts: booked.skippedStarts,
  }
}

/**
 * Declines one of the session tutor's Lesson Requests, attaching the tutor's
 * optional message.
 */
export function declineLessonRequest(
  store: MockStore,
  now: string,
  requestId: string,
  message?: string,
): LessonRequestView {
  const state = store.read()
  const request = requestToAnswer(state, requestId)

  const text = message?.trim() ?? ''
  const declined: LessonRequest = {
    ...request,
    status: 'declined',
    messages:
      text === ''
        ? request.messages
        : [...request.messages, { from: 'tutor', text, sentAt: now }],
  }
  const updated = store.update((current) =>
    withNotification(
      {
        ...current,
        lessonRequests: current.lessonRequests.map((each) =>
          each.id === request.id ? declined : each,
        ),
      },
      {
        recipientId: request.studentId,
        type: 'lesson-request-declined',
        createdAt: now,
        lessonRequestId: request.id,
      },
    ),
  )
  return viewOf(updated, now, declined)
}
