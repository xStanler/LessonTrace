import { addDays, addMinutes, localToInstant, weekdayOf } from '@/data-source/localTime'
import { DomainError } from '@/domain/errors'
import type { Booking, Lesson } from '@/domain/lessons'
import type { NotificationType } from '@/domain/notifications'
import {
  lessonPrice,
  type CounterProposal,
  type CounterProposalInput,
  type CreateLessonRequestInput,
  type LessonRequest,
  type LessonRequestActions,
  type LessonRequestApproval,
  type LessonRequestView,
  type RequestableStartsQuery,
  type RequestableStartsWeek,
} from '@/domain/requests'
import { requireRole, requireSessionUser } from './actor'
import { bookingWeek } from './bookingWindow'
import { sessionSideOf } from './cancellationPolicy'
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
import {
  counterProposalSlotProblem,
  lessonTimesOverlap,
  overlapsScheduledLesson,
  slotProblem,
} from './slotValidity'
import type { MockState, MockStore } from './store'
import type { Role } from '@/domain/tutors'

const HOUR = 60

/** The earlier of creation + 48 h and the lesson start − 2 days. */
function expiryOf(createdAt: string, start: string): string {
  const afterCreation = addMinutes(createdAt, 48 * HOUR)
  const beforeLesson = addMinutes(start, -48 * HOUR)
  return afterCreation < beforeLesson ? afterCreation : beforeLesson
}

/**
 * Whether the tutor can still approve or decline `request`: it is pending,
 * or the student declined the tutor's Counter-proposal.
 */
function awaitsTutor(request: LessonRequest): boolean {
  return request.status === 'pending' || request.status === 'counter-declined'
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
    actions: actionsFor(state, request),
  }
  if (request.series !== undefined && awaitsTutor(request)) {
    view.clashingStarts = clashingStartsOf(state, now, request)
  }
  return view
}

/** What the session user may do with `request` now. */
function actionsFor(state: MockState, request: LessonRequest): LessonRequestActions {
  const side = sessionSideOf(state, request)
  const tutorAnswers = side === 'tutor' && awaitsTutor(request)
  const studentAnswers = side === 'student' && request.status === 'countered'
  return {
    approve: tutorAnswers,
    decline: tutorAnswers,
    counterPropose: side === 'tutor' && request.status === 'pending',
    withdraw: side === 'student' && request.status === 'pending',
    acceptCounterProposal: studentAnswers,
    declineCounterProposal: studentAnswers,
  }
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
 * The session tutor's Lesson Request `requestId`, which must be pending or,
 * when `alsoCounterDeclined`, back with the tutor after the student declined
 * a Counter-proposal. Other tutors' requests are reported as not found.
 */
function requestToAnswer(
  state: MockState,
  requestId: string,
  { alsoCounterDeclined }: { alsoCounterDeclined: boolean },
): LessonRequest {
  const tutor = requireRole(state, 'tutor')
  const request = state.lessonRequests.find(
    (each) => each.id === requestId && each.tutorId === tutor.id,
  )
  if (request === undefined) throw new DomainError('not-found', `No Lesson Request ${requestId}`)
  const answerable = alsoCounterDeclined ? awaitsTutor(request) : request.status === 'pending'
  if (!answerable) {
    throw new DomainError('lesson-request-not-pending', `Lesson Request ${requestId} is ${request.status}`)
  }
  return request
}

/**
 * The session student's Lesson Request `requestId`. Other students'
 * requests are reported as not found.
 */
function studentsRequest(state: MockState, requestId: string): LessonRequest {
  const student = requireRole(state, 'student')
  const request = state.lessonRequests.find(
    (each) => each.id === requestId && each.studentId === student.id,
  )
  if (request === undefined) throw new DomainError('not-found', `No Lesson Request ${requestId}`)
  return request
}

/**
 * The session student's Lesson Request `requestId`, which must carry an
 * open Counter-proposal. Other students' requests are reported as not found.
 */
function counteredRequest(state: MockState, requestId: string): LessonRequest & { counterProposal: CounterProposal } {
  const request = studentsRequest(state, requestId)
  if (request.status !== 'countered' || request.counterProposal === undefined) {
    throw new DomainError('lesson-request-not-countered', `Lesson Request ${requestId} is ${request.status}`)
  }
  return { ...request, counterProposal: request.counterProposal }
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
 * The other open requests to the same tutor that lose to `approved` now
 * that it has taken `taken`, judged at the time each still competes for
 * (see `contestedTimeOf`). A one-time request loses when its lesson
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
    if (each.id === approved.id || each.tutorId !== approved.tutorId) return false
    const contested = contestedTimeOf(each)
    if (contested === null) return false
    const starts =
      approved.series === undefined ? [contested.start] : requestedStartsOf(contested, now)
    return starts.some((start) => overlapsTaken(start, contested.length))
  })
}

/**
 * The time an open request still competes for, as a request at that time:
 * a pending or counter-declined request its own, a countered one its
 * Counter-proposal's. Null once the request has an outcome.
 */
function contestedTimeOf(request: LessonRequest): LessonRequest | null {
  if (awaitsTutor(request)) return request
  if (request.status === 'countered' && request.counterProposal !== undefined) {
    return atCounterProposal(request, request.counterProposal)
  }
  return null
}

/** `request` moved to the Counter-proposal's start (and series pattern). */
function atCounterProposal(request: LessonRequest, counterProposal: CounterProposal): LessonRequest {
  const moved: LessonRequest = { ...request, start: counterProposal.start }
  if (counterProposal.series === undefined) delete moved.series
  else moved.series = counterProposal.series
  return moved
}

/**
 * Approves `request` as it stands (its time may be a Counter-proposal's):
 * books it, declines the requests competing for the time it takes, and
 * notifies `notify` of the approval.
 */
function approve(
  store: MockStore,
  now: string,
  request: LessonRequest,
  notify: { recipientId: string; type: NotificationType },
): LessonRequestApproval {
  const state = store.read()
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
    { ...notify, createdAt: now, lessonRequestId: request.id },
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
 * Approves one of the session tutor's Lesson Requests, pending or
 * counter-declined, at its original time: it becomes `approved` and its
 * Booking is created, a single lesson or a Lesson Series with its clashing
 * dates skipped.
 */
export function approveLessonRequest(
  store: MockStore,
  now: string,
  requestId: string,
): LessonRequestApproval {
  const request = requestToAnswer(store.read(), requestId, { alsoCounterDeclined: true })
  return approve(store, now, request, { recipientId: request.studentId, type: 'lesson-request-approved' })
}

/**
 * Declines one of the session tutor's Lesson Requests, pending or
 * counter-declined, attaching the tutor's optional message.
 */
export function declineLessonRequest(
  store: MockStore,
  now: string,
  requestId: string,
  message?: string,
): LessonRequestView {
  const request = requestToAnswer(store.read(), requestId, { alsoCounterDeclined: true })
  const declined = withMessage({ ...request, status: 'declined' }, 'tutor', message, now)
  const updated = store.update((current) =>
    withNotification(replaced(current, declined), {
      recipientId: request.studentId,
      type: 'lesson-request-declined',
      createdAt: now,
      lessonRequestId: request.id,
    }),
  )
  return viewOf(updated, now, declined)
}

/** `text` trimmed, attached to `request` as a message from `from` unless blank. */
function withMessage(
  request: LessonRequest,
  from: Role,
  text: string | undefined,
  sentAt: string,
): LessonRequest {
  const trimmed = text?.trim() ?? ''
  return trimmed === ''
    ? request
    : { ...request, messages: [...request.messages, { from, text: trimmed, sentAt }] }
}

/**
 * Answers one of the session tutor's pending Lesson Requests with a
 * Counter-proposal: another start for the same lesson, or for the first
 * lesson of the same series, which then follows the proposed weekday and
 * time. The student has 48 h to answer, capped at 2 days before the
 * proposed lesson.
 */
export function sendCounterProposal(
  store: MockStore,
  now: string,
  requestId: string,
  input: CounterProposalInput,
): LessonRequestView {
  const state = store.read()
  const request = requestToAnswer(state, requestId, { alsoCounterDeclined: false })
  const start = new Date(input.start).toISOString()
  const problem = counterProposalSlotProblem(state, now, request.tutorId, start, request.length)
  if (problem !== null) {
    throw new DomainError(problem, `Can't propose a lesson at ${start}`)
  }
  const counterProposal: CounterProposal = {
    start,
    ...(request.series === undefined
      ? {}
      : { series: seriesPatternOf(start, request.series.endDate) }),
    sentAt: now,
  }

  const countered: LessonRequest = withMessage(
    { ...request, status: 'countered', counterProposal, expiresAt: expiryOf(now, start) },
    'tutor',
    input.message,
    now,
  )
  const updated = store.update((current) =>
    withNotification(replaced(current, countered), {
      recipientId: request.studentId,
      type: 'counter-proposal-received',
      createdAt: now,
      lessonRequestId: request.id,
    }),
  )
  return viewOf(updated, now, countered)
}

/**
 * The session student accepts the Counter-proposal on their request: it is
 * approved and booked at the proposed time, and the tutor is notified.
 */
export function acceptCounterProposal(
  store: MockStore,
  now: string,
  requestId: string,
): LessonRequestApproval {
  const request = counteredRequest(store.read(), requestId)
  return approve(store, now, atCounterProposal(request, request.counterProposal), {
    recipientId: request.tutorId,
    type: 'counter-proposal-accepted',
  })
}

/**
 * The session student declines the Counter-proposal on their request: it
 * becomes `counter-declined`, back with the tutor to approve or decline the
 * original time within 48 h (capped at 2 days before the lesson).
 */
export function declineCounterProposal(
  store: MockStore,
  now: string,
  requestId: string,
): LessonRequestView {
  const request = counteredRequest(store.read(), requestId)
  const declined: LessonRequest = {
    ...request,
    status: 'counter-declined',
    expiresAt: expiryOf(now, request.start),
  }
  const updated = store.update((current) =>
    withNotification(replaced(current, declined), {
      recipientId: request.tutorId,
      type: 'counter-proposal-declined',
      createdAt: now,
      lessonRequestId: request.id,
    }),
  )
  return viewOf(updated, now, declined)
}

/**
 * The session student withdraws their pending Lesson Request before the
 * tutor answers it, and the tutor is notified.
 */
export function withdrawLessonRequest(
  store: MockStore,
  now: string,
  requestId: string,
): LessonRequestView {
  const request = studentsRequest(store.read(), requestId)
  if (request.status !== 'pending') {
    throw new DomainError('lesson-request-not-pending', `Lesson Request ${requestId} is ${request.status}`)
  }
  const withdrawn: LessonRequest = { ...request, status: 'withdrawn' }
  const updated = store.update((current) =>
    withNotification(replaced(current, withdrawn), {
      recipientId: request.tutorId,
      type: 'lesson-request-withdrawn',
      createdAt: now,
      lessonRequestId: request.id,
    }),
  )
  return viewOf(updated, now, withdrawn)
}

/** `state` with the Lesson Request of the same id replaced by `request`. */
function replaced(state: MockState, request: LessonRequest): MockState {
  return {
    ...state,
    lessonRequests: state.lessonRequests.map((each) => (each.id === request.id ? request : each)),
  }
}

/**
 * Expires every open request (pending, countered or counter-declined) whose
 * expiry has come by `now`, notifying both sides as of the expiry. Returns
 * `state` itself when nothing expires.
 */
export function expireLessonRequests(state: MockState, now: string): MockState {
  const expiring = state.lessonRequests.filter(
    (each) => contestedTimeOf(each) !== null && each.expiresAt <= now,
  )
  if (expiring.length === 0) return state
  const expiringIds = new Set(expiring.map((each) => each.id))
  const expired: MockState = {
    ...state,
    lessonRequests: state.lessonRequests.map((each) =>
      expiringIds.has(each.id) ? { ...each, status: 'expired' as const } : each,
    ),
  }
  return expiring.reduce(
    (current, each) =>
      [each.studentId, each.tutorId].reduce(
        (withOne, recipientId) =>
          withNotification(withOne, {
            recipientId,
            type: 'lesson-request-expired',
            createdAt: each.expiresAt,
            lessonRequestId: each.id,
          }),
        current,
      ),
    expired,
  )
}
