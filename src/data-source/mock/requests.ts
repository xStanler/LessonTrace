import { addDays, addMinutes, localToInstant, weekdayOf } from '@/data-source/localTime'
import { DomainError } from '@/domain/errors'
import {
  lessonPrice,
  type CreateLessonRequestInput,
  type LessonRequest,
  type LessonRequestView,
  type RequestableStartsQuery,
  type RequestableStartsWeek,
} from '@/domain/requests'
import { requireRole, requireSessionUser } from './actor'
import { bookingWeek } from './bookingWindow'
import { CATALOGUE } from './catalogue'
import { withNotification } from './notifications'
import { slotProblem } from './slotValidity'
import type { MockState, MockStore } from './store'

const HOUR = 60

/** The earlier of creation + 48 h and the lesson start − 2 days. */
function expiryOf(createdAt: string, start: string): string {
  const afterCreation = addMinutes(createdAt, 48 * HOUR)
  const beforeLesson = addMinutes(start, -48 * HOUR)
  return afterCreation < beforeLesson ? afterCreation : beforeLesson
}

function nextRequestId(state: MockState): string {
  const taken = new Set(state.lessonRequests.map((each) => each.id))
  let number = state.lessonRequests.length + 1
  while (taken.has(`lesson-request-${String(number)}`)) number += 1
  return `lesson-request-${String(number)}`
}

function viewOf(state: MockState, request: LessonRequest): LessonRequestView {
  const nameOf = (userId: string) =>
    state.users.find((each) => each.id === userId)?.name ?? userId
  const subjectId =
    state.tutorProfiles
      .find((each) => each.tutorId === request.tutorId)
      ?.offerings.find((each) => each.id === request.offeringId)?.subjectId ?? ''
  return {
    ...request,
    tutorName: nameOf(request.tutorId),
    studentName: nameOf(request.studentId),
    subject: CATALOGUE.subjects.find((each) => each.id === subjectId) ?? {
      id: subjectId,
      name: subjectId,
    },
    level: CATALOGUE.levels.find((each) => each.id === request.levelId) ?? {
      id: request.levelId,
      name: request.levelId,
    },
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
    id: nextRequestId(state),
    studentId: student.id,
    tutorId: input.tutorId,
    offeringId: offering.id,
    levelId: input.levelId,
    length: input.length,
    start,
    price: lessonPrice(offering.hourlyRate, input.length),
    message: message === '' ? null : message,
    status: 'pending',
    createdAt: now,
    expiresAt: expiryOf(now, start),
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
  return viewOf(updated, request)
}

/** Requests the session user sent as a student or received as a tutor. */
export function listLessonRequests(state: MockState): LessonRequestView[] {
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
    .map((each) => viewOf(state, each))
}
