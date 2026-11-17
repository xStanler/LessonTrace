import { DomainError } from '@/domain/errors'
import type { LessonRequestAccess, TutorProfile } from '@/domain/profiles'
import { CATALOGUE } from './catalogue'
import { ratingOf, reviewsOf } from './reviews'
import type { MockState } from './store'

/** Whether the session user may send a Lesson Request. */
function lessonRequestAccessOf(state: MockState): LessonRequestAccess {
  const user = state.users.find((each) => each.id === state.sessionUserId)
  if (user === undefined) return 'log-in-first'
  return user.roles.includes('student') ? 'allowed' : 'students-only'
}

/** The public Tutor Profile, with catalogue names resolved. */
export function getTutorProfile(state: MockState, tutorId: string): TutorProfile {
  const profile = state.tutorProfiles.find((each) => each.tutorId === tutorId)
  const user = state.users.find((each) => each.id === tutorId)
  if (profile === undefined || user === undefined) {
    throw new DomainError('not-found', `No tutor ${tutorId}`)
  }

  return {
    tutorId,
    name: user.name,
    photoUrl: user.photoUrl,
    bio: profile.bio,
    offerings: profile.offerings.map((each) => ({
      id: each.id,
      subject: CATALOGUE.subjects.find((subject) => subject.id === each.subjectId) ?? {
        id: each.subjectId,
        name: each.subjectId,
      },
      levels: CATALOGUE.levels.filter((level) => each.levelIds.includes(level.id)),
      hourlyRate: each.hourlyRate,
      lengths: each.lengths,
    })),
    certificates: state.certificates
      .filter((each) => each.tutorId === tutorId)
      .map(({ id, name, issuer, year, fileUrl }) => ({ id, name, issuer, year, fileUrl })),
    reviews: reviewsOf(state, tutorId).map((each) => ({
      id: each.id,
      authorName:
        state.users.find((candidate) => candidate.id === each.studentId)?.name ??
        'Uczeń',
      stars: each.stars,
      text: each.text,
      updatedAt: each.updatedAt,
    })),
    rating: ratingOf(state, tutorId),
    lessonRequestAccess: lessonRequestAccessOf(state),
    // An approved student late cancellation is not held against the tutor.
    lateCancellationCount: state.lessons.filter(
      (each) =>
        each.tutorId === tutorId &&
        each.status === 'late-cancelled' &&
        each.cancelledBy === 'tutor',
    ).length,
  }
}
