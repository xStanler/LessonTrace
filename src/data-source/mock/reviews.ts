import { DomainError } from '@/domain/errors'
import type { Booking, Lesson, LessonSeriesBooking } from '@/domain/lessons'
import type { OwnReview, Review, ReviewEligibility, ReviewInput } from '@/domain/profiles'
import { requireRole } from './actor'
import { lessonSeriesViewOf } from './lessonSeries'
import { lessonStatusAt } from './lessons'
import { nextId } from './sequentialId'
import type { MockState, MockStore } from './store'

/**
 * Review rules: one editable Review per student and tutor, allowed once the
 * student has a completed Booking with the tutor. No tutor replies.
 */

/** Completed lessons that make a Lesson Series reviewable before it ends. */
const SERIES_LESSONS_TO_REVIEW = 5

/** A tutor's Reviews, newest edit first. */
export function reviewsOf(state: MockState, tutorId: string): Review[] {
  return state.reviews
    .filter((each) => each.tutorId === tutorId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** Rating: the average Review stars, or null without Reviews. */
export function ratingOf(state: MockState, tutorId: string): number | null {
  const stars = state.reviews
    .filter((each) => each.tutorId === tutorId)
    .map((each) => each.stars)
  if (stars.length === 0) return null
  return stars.reduce((sum, each) => sum + each, 0) / stars.length
}

/**
 * Whether the student has a completed Booking with the tutor at `now`: a
 * completed single lesson (a seeded lesson without a Booking counts as one),
 * or a Lesson Series with 5 completed lessons, or cancelled or past its end
 * date after at least one.
 */
function hasCompletedBooking(
  state: MockState,
  now: string,
  parties: { tutorId: string; studentId: string },
): boolean {
  const completed = state.lessons.filter(
    (each) =>
      each.tutorId === parties.tutorId &&
      each.studentId === parties.studentId &&
      lessonStatusAt(each, now) === 'completed',
  )
  const bookingOf = (lesson: Lesson): Booking | undefined =>
    state.bookings.find((each) => each.id === lesson.bookingId)

  const completedPerSeries = new Map<LessonSeriesBooking, number>()
  for (const each of completed) {
    const booking = bookingOf(each)
    if (booking?.kind !== 'series') return true
    completedPerSeries.set(booking, (completedPerSeries.get(booking) ?? 0) + 1)
  }
  return [...completedPerSeries].some(
    ([series, count]) =>
      count >= SERIES_LESSONS_TO_REVIEW ||
      series.cancelledAt !== undefined ||
      lessonSeriesViewOf(state, now, series)?.status === 'ended',
  )
}

function ownReview(state: MockState, tutorId: string, studentId: string): Review | null {
  return (
    state.reviews.find((each) => each.tutorId === tutorId && each.studentId === studentId) ?? null
  )
}

/** Whether the session student may review the tutor, and their Review so far. */
export function getReviewEligibility(
  state: MockState,
  now: string,
  tutorId: string,
): ReviewEligibility {
  const student = requireRole(state, 'student')
  if (!state.tutorProfiles.some((each) => each.tutorId === tutorId)) {
    throw new DomainError('not-found', `No tutor ${tutorId}`)
  }
  const review = ownReview(state, tutorId, student.id)
  return {
    eligible: review !== null || hasCompletedBooking(state, now, { tutorId, studentId: student.id }),
    review,
  }
}

/** Writes the session student's Review of the tutor, or edits the one they have. */
export function saveReview(
  store: MockStore,
  now: string,
  tutorId: string,
  input: ReviewInput,
): Review {
  const state = store.read()
  const { eligible, review } = getReviewEligibility(state, now, tutorId)
  if (!eligible) {
    throw new DomainError('not-eligible-to-review', `No completed Booking with ${tutorId}`)
  }
  if (!Number.isInteger(input.stars) || input.stars < 1 || input.stars > 5) {
    throw new DomainError('invalid-review-stars', `Not 1–5 stars: ${String(input.stars)}`)
  }
  const text = input.text?.trim() ?? ''
  const fields = { stars: input.stars, text: text === '' ? null : text, updatedAt: now }

  const saved: Review =
    review === null
      ? {
          id: nextId('review', state.reviews),
          tutorId,
          studentId: requireRole(state, 'student').id,
          createdAt: now,
          ...fields,
        }
      : { ...review, ...fields }
  store.update((current) => ({
    ...current,
    reviews: [...current.reviews.filter((each) => each.id !== saved.id), saved],
  }))
  return saved
}

/** The session student's own Reviews with the tutors' names, latest edit first. */
export function listOwnReviews(state: MockState): OwnReview[] {
  const student = requireRole(state, 'student')
  return state.reviews
    .filter((each) => each.studentId === student.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((each) => ({
      ...each,
      tutorName: state.users.find((user) => user.id === each.tutorId)?.name ?? '',
    }))
}
