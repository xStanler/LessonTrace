import { DomainError } from '@/domain/errors'
import type { Lesson } from '@/domain/lessons'
import { requireRole } from './actor'
import type { MockState } from './store'

/**
 * Whether lessons between this tutor and student are recorded right now:
 * only when both have Recording Consent.
 */
export function bothConsent(
  state: MockState,
  parties: { tutorId: string; studentId: string },
): boolean {
  const consentOf = (userId: string) =>
    state.users.find((each) => each.id === userId)?.recordingConsent ?? false
  return consentOf(parties.tutorId) && consentOf(parties.studentId)
}

/** Whether lessons the session student books with `tutorId` would be recorded. */
export function wouldLessonsBeRecorded(state: MockState, tutorId: string): boolean {
  const student = requireRole(state, 'student')
  if (!state.tutorProfiles.some((each) => each.tutorId === tutorId)) {
    throw new DomainError('not-found', `No tutor ${tutorId}`)
  }
  return bothConsent(state, { tutorId, studentId: student.id })
}

/**
 * Whether a Lesson will be (or was) recorded: settled once it has started,
 * and until then following both sides' current Recording Consent.
 */
export function isRecorded(state: MockState, lesson: Lesson): boolean {
  return lesson.recorded ?? bothConsent(state, lesson)
}

/**
 * Settles `recorded` on `userId`'s lessons that have started by `now`, so a
 * Recording Consent change made afterwards only affects lessons still to
 * come. Call it before the change.
 */
export function settleStartedLessons(state: MockState, now: string, userId: string): MockState {
  return {
    ...state,
    lessons: state.lessons.map((each) =>
      each.recorded === undefined &&
      each.start <= now &&
      (each.tutorId === userId || each.studentId === userId)
        ? { ...each, recorded: bothConsent(state, each) }
        : each,
    ),
  }
}
