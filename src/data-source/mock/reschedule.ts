import { addDays, addMinutes, localToInstant } from '@/data-source/localTime'
import { DomainError } from '@/domain/errors'
import type { Lesson, LessonSeriesBooking } from '@/domain/lessons'
import type { LessonRequestMessage } from '@/domain/requests'
import type {
  RescheduleAcceptance,
  RescheduleProposal,
  RescheduleProposalInput,
  RescheduleProposalStatus,
  RescheduleProposalView,
  RescheduleStartsQuery,
  RescheduleTarget,
} from '@/domain/reschedule'
import type { LessonLength, Role, User } from '@/domain/tutors'
import { requireSessionUser } from './actor'
import { occupiesTime } from './calendar'
import { lessonStatusAt, lessonViewOf } from './lessons'
import { namesOf } from './names'
import { withNotification } from './notifications'
import { nextId } from './sequentialId'
import { proposedSlotProblem } from './slotValidity'
import type { MockState, MockStore } from './store'

/**
 * Reschedule Proposal rules: either side of a scheduled lesson (or of a
 * Lesson Series with a skipped date) proposes a new time, and the other side
 * accepts (the lesson moves, or the skipped date gets its lesson) or
 * declines (nothing changes). Moving a lesson never cancels it, so it never
 * counts as a Late Cancellation. A pending proposal lapses when the lesson
 * starts or the proposed time comes, whichever is first.
 */

type Side = Role

/** Which side of a tutor–student pair the user is on, or null for neither. */
function sideOf(user: User, parties: { tutorId: string; studentId: string }): Side | null {
  if (user.roles.includes('tutor') && parties.tutorId === user.id) return 'tutor'
  if (user.roles.includes('student') && parties.studentId === user.id) return 'student'
  return null
}

/** What a target stands for: the lesson as it is, or the skipped date's would-be lesson. */
interface ResolvedTarget {
  tutorId: string
  studentId: string
  offeringId: string
  levelId: string
  length: LessonLength
  price: number
  originalStart: string
  /** The lesson being moved, for a lesson target. */
  lesson?: Lesson
  /** The series whose skipped date is filled, for a skipped-date target. */
  booking?: LessonSeriesBooking
}

/**
 * The target as it stands at `now`. A lesson must be scheduled and not yet
 * started (`lesson-not-scheduled`); a skipped date must be one of its
 * series' skipped starts (`not-found`).
 */
function resolveTarget(state: MockState, now: string, target: RescheduleTarget): ResolvedTarget {
  if (target.kind === 'lesson') {
    const lesson = state.lessons.find((each) => each.id === target.lessonId)
    if (lesson === undefined) throw new DomainError('not-found', `No lesson ${target.lessonId}`)
    if (lessonStatusAt(lesson, now) !== 'scheduled' || lesson.start <= now) {
      throw new DomainError('lesson-not-scheduled', `Lesson ${lesson.id} is no longer scheduled`)
    }
    return { ...lesson, originalStart: lesson.start, lesson }
  }
  const booking = state.bookings.find(
    (each): each is LessonSeriesBooking => each.id === target.bookingId && each.kind === 'series',
  )
  const request = state.lessonRequests.find((each) => each.id === booking?.lessonRequestId)
  if (
    booking === undefined ||
    request === undefined ||
    !booking.series.skippedStarts.includes(target.skippedStart)
  ) {
    throw new DomainError('not-found', `No skipped date ${target.skippedStart} in ${target.bookingId}`)
  }
  if (booking.cancelledAt !== undefined) {
    throw new DomainError('lesson-series-not-active', `Lesson Series ${booking.id} was cancelled`)
  }
  return {
    tutorId: booking.tutorId,
    studentId: booking.studentId,
    offeringId: request.offeringId,
    levelId: request.levelId,
    length: request.length,
    price: request.price,
    originalStart: target.skippedStart,
    booking,
  }
}

/** The session user's target and their side of it; anyone else's is not found. */
function ownTarget(
  state: MockState,
  now: string,
  target: RescheduleTarget,
): { resolved: ResolvedTarget; side: Side } {
  const user = requireSessionUser(state)
  const resolved = resolveTarget(state, now, target)
  const side = sideOf(user, resolved)
  if (side === null) throw new DomainError('not-found', 'Not one of your lessons')
  return { resolved, side }
}

function sameTarget(a: RescheduleTarget, b: RescheduleTarget): boolean {
  return a.kind === 'lesson'
    ? b.kind === 'lesson' && a.lessonId === b.lessonId
    : b.kind === 'skipped-series-date' &&
        a.bookingId === b.bookingId &&
        a.skippedStart === b.skippedStart
}

/**
 * A proposal's status at `now`: a pending one has lapsed once its time has
 * come or its lesson no longer takes place.
 */
function statusAt(state: MockState, now: string, proposal: RescheduleProposal): RescheduleProposalStatus {
  if (proposal.status !== 'pending') return proposal.status
  return now >= proposal.lapsesAt || isTargetGone(state, proposal) ? 'lapsed' : 'pending'
}

/** Whether the proposal's lesson no longer takes place, or its series was cancelled. */
function isTargetGone(state: MockState, proposal: RescheduleProposal): boolean {
  const { target } = proposal
  if (target.kind === 'lesson') {
    const lesson = state.lessons.find((each) => each.id === target.lessonId)
    return lesson === undefined || !occupiesTime(lesson)
  }
  // A cancelled series' skipped dates can no longer be filled.
  const booking = state.bookings.find((each) => each.id === target.bookingId)
  return booking === undefined || (booking.kind === 'series' && booking.cancelledAt !== undefined)
}

/**
 * Lapses every pending proposal whose time has come by `now`, notifying both
 * sides as of the lapse. One whose lesson was cancelled meanwhile lapses on
 * read without a notification of its own: the cancellation was notified.
 * Returns `state` itself when nothing lapses.
 */
export function lapseRescheduleProposals(state: MockState, now: string): MockState {
  const lapsing = state.rescheduleProposals.filter(
    (each) => each.status === 'pending' && each.lapsesAt <= now && !isTargetGone(state, each),
  )
  if (lapsing.length === 0) return state
  const lapsingIds = new Set(lapsing.map((each) => each.id))
  const lapsed: MockState = {
    ...state,
    rescheduleProposals: state.rescheduleProposals.map((each) =>
      lapsingIds.has(each.id) ? { ...each, status: 'lapsed' as const } : each,
    ),
  }
  return lapsing.reduce(
    (current, proposal) =>
      [proposal.studentId, proposal.tutorId].reduce(
        (withOne, recipientId) =>
          withNotification(withOne, {
            recipientId,
            type: 'reschedule-lapsed',
            createdAt: proposal.lapsesAt,
            rescheduleProposalId: proposal.id,
          }),
        current,
      ),
    lapsed,
  )
}

function viewOf(state: MockState, now: string, proposal: RescheduleProposal): RescheduleProposalView {
  const status = statusAt(state, now, proposal)
  const user = state.users.find((each) => each.id === state.sessionUserId)
  const side = user === undefined ? null : sideOf(user, proposal)
  return {
    ...proposal,
    status,
    ...namesOf(state, proposal),
    canAnswer: status === 'pending' && side !== null && side !== proposal.proposedBy,
  }
}

/** Why `start` can't be proposed for the target, or null when it can. */
function startProblem(
  state: MockState,
  now: string,
  resolved: ResolvedTarget,
  start: string,
  proposedBy: Side,
) {
  if (start === resolved.originalStart) return 'slot-unavailable'
  return proposedSlotProblem(state, now, {
    tutorId: resolved.tutorId,
    start,
    length: resolved.length,
    proposedBy,
    movingLessonId: resolved.lesson?.id,
  })
}

function withMessage(
  messages: LessonRequestMessage[],
  from: Side,
  text: string | undefined,
  sentAt: string,
): LessonRequestMessage[] {
  const trimmed = text?.trim() ?? ''
  return trimmed === '' ? messages : [...messages, { from, text: trimmed, sentAt }]
}

/** Sends a Reschedule Proposal as the session user, notifying the other side. */
export function proposeReschedule(
  store: MockStore,
  now: string,
  input: RescheduleProposalInput,
): RescheduleProposalView {
  const state = store.read()
  const { resolved, side } = ownTarget(state, now, input.target)
  const alreadyPending = state.rescheduleProposals.some(
    (each) => sameTarget(each.target, input.target) && statusAt(state, now, each) === 'pending',
  )
  if (alreadyPending) {
    throw new DomainError('reschedule-proposal-already-pending', 'A Reschedule Proposal is waiting for an answer')
  }
  const start = new Date(input.start).toISOString()
  const problem = startProblem(state, now, resolved, start, side)
  if (problem !== null) throw new DomainError(problem, `Can't move the lesson to ${start}`)

  const proposal: RescheduleProposal = {
    id: nextId('reschedule-proposal', state.rescheduleProposals),
    target: input.target,
    tutorId: resolved.tutorId,
    studentId: resolved.studentId,
    offeringId: resolved.offeringId,
    levelId: resolved.levelId,
    length: resolved.length,
    proposedBy: side,
    originalStart: resolved.originalStart,
    start,
    messages: withMessage([], side, input.message, now),
    status: 'pending',
    createdAt: now,
    // A skipped date has no lesson to start; only the proposed time counts.
    lapsesAt:
      input.target.kind === 'lesson' && resolved.originalStart < start
        ? resolved.originalStart
        : start,
  }
  const updated = store.update((current) =>
    withNotification(
      { ...current, rescheduleProposals: [...current.rescheduleProposals, proposal] },
      {
        recipientId: side === 'tutor' ? proposal.studentId : proposal.tutorId,
        type: 'reschedule-proposed',
        createdAt: now,
        rescheduleProposalId: proposal.id,
      },
    ),
  )
  return viewOf(updated, now, proposal)
}

/** Every start on `query.date` the session user could propose for the target. */
export function getRescheduleStarts(
  state: MockState,
  now: string,
  query: RescheduleStartsQuery,
): string[] {
  const { resolved, side } = ownTarget(state, now, query.target)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(query.date) || addDays(query.date, 0) !== query.date) {
    throw new DomainError('outside-reschedule-window', `Not a date: ${query.date}`)
  }
  const end = localToInstant(addDays(query.date, 1), '00:00')
  const starts: string[] = []
  for (let start = localToInstant(query.date, '00:00'); start < end; start = addMinutes(start, 15)) {
    if (startProblem(state, now, resolved, start, side) === null) starts.push(start)
  }
  return starts
}

/**
 * A pending proposal on one of the session user's lessons that they are to
 * answer: the proposer can't, and anyone else gets `not-found`.
 */
function proposalToAnswer(
  state: MockState,
  now: string,
  proposalId: string,
): { proposal: RescheduleProposal; side: Side } {
  const user = requireSessionUser(state)
  const proposal = state.rescheduleProposals.find((each) => each.id === proposalId)
  const side = proposal === undefined ? null : sideOf(user, proposal)
  if (proposal === undefined || side === null) {
    throw new DomainError('not-found', `No Reschedule Proposal ${proposalId}`)
  }
  if (side === proposal.proposedBy) {
    throw new DomainError('not-allowed-for-role', 'The other side answers a Reschedule Proposal')
  }
  if (statusAt(state, now, proposal) !== 'pending') {
    throw new DomainError('reschedule-proposal-not-pending', `Reschedule Proposal ${proposalId} is no longer pending`)
  }
  return { proposal, side }
}

/** Replaces the proposal and notifies its proposer of the answer. */
function withAnswer(
  state: MockState,
  now: string,
  answered: RescheduleProposal,
): MockState {
  return withNotification(
    {
      ...state,
      rescheduleProposals: state.rescheduleProposals.map((each) =>
        each.id === answered.id ? answered : each,
      ),
    },
    {
      recipientId: answered.proposedBy === 'tutor' ? answered.tutorId : answered.studentId,
      type: answered.status === 'accepted' ? 'reschedule-accepted' : 'reschedule-declined',
      createdAt: now,
      rescheduleProposalId: answered.id,
    },
  )
}

/**
 * Accepts a Reschedule Proposal: the lesson moves to the proposed time, or
 * the skipped series date gets a new lesson there. The time must still be
 * free (`slot-unavailable`).
 */
export function acceptRescheduleProposal(
  store: MockStore,
  now: string,
  proposalId: string,
  message?: string,
): RescheduleAcceptance {
  const state = store.read()
  const { proposal, side } = proposalToAnswer(state, now, proposalId)
  const resolved = resolveTarget(state, now, proposal.target)
  const problem = startProblem(state, now, resolved, proposal.start, proposal.proposedBy)
  if (problem !== null) throw new DomainError(problem, `Can't move the lesson to ${proposal.start}`)

  let moved: Lesson
  let withLesson: MockState
  if (resolved.lesson !== undefined) {
    moved = { ...resolved.lesson, start: proposal.start }
    withLesson = {
      ...state,
      lessons: state.lessons.map((each) => (each.id === moved.id ? moved : each)),
    }
  } else if (resolved.booking !== undefined) {
    const booking = resolved.booking
    moved = {
      id: nextId('lesson', state.lessons),
      bookingId: booking.id,
      tutorId: resolved.tutorId,
      studentId: resolved.studentId,
      offeringId: resolved.offeringId,
      levelId: resolved.levelId,
      start: proposal.start,
      length: resolved.length,
      price: resolved.price,
      status: 'scheduled',
    }
    const filled: LessonSeriesBooking = {
      ...booking,
      series: {
        ...booking.series,
        skippedStarts: booking.series.skippedStarts.filter((each) => each !== resolved.originalStart),
      },
    }
    withLesson = {
      ...state,
      lessons: [...state.lessons, moved],
      bookings: state.bookings.map((each) => (each.id === booking.id ? filled : each)),
    }
  } else {
    throw new Error(`Reschedule Proposal ${proposal.id} has no target`)
  }

  const accepted: RescheduleProposal = {
    ...proposal,
    status: 'accepted',
    messages: withMessage(proposal.messages, side, message, now),
  }
  const updated = store.update(() => withAnswer(withLesson, now, accepted))
  return { proposal: viewOf(updated, now, accepted), lesson: lessonViewOf(updated, now, moved) }
}

/** Declines a Reschedule Proposal; the lesson stays as it was. */
export function declineRescheduleProposal(
  store: MockStore,
  now: string,
  proposalId: string,
  message?: string,
): RescheduleProposalView {
  const state = store.read()
  const { proposal, side } = proposalToAnswer(state, now, proposalId)
  const declined: RescheduleProposal = {
    ...proposal,
    status: 'declined',
    messages: withMessage(proposal.messages, side, message, now),
  }
  const updated = store.update((current) => withAnswer(current, now, declined))
  return viewOf(updated, now, declined)
}

/** The Reschedule Proposals of the session user's lessons, newest first. */
export function listRescheduleProposals(state: MockState, now: string): RescheduleProposalView[] {
  const user = requireSessionUser(state)
  return state.rescheduleProposals
    .filter((each) => sideOf(user, each) !== null)
    .reverse()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((each) => viewOf(state, now, each))
}
