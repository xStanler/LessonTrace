import type { Level, Subject } from '@/domain/catalogue'
import { CATALOGUE } from './catalogue'
import type { MockState } from './store'

/**
 * The names behind the ids a Lesson Request or Lesson carries: who the tutor
 * and student are, and the Offering's Subject and the Level.
 */
export function namesOf(
  state: MockState,
  ids: { tutorId: string; studentId: string; offeringId: string; levelId: string },
): { tutorName: string; studentName: string; subject: Subject; level: Level } {
  const nameOf = (userId: string) =>
    state.users.find((each) => each.id === userId)?.name ?? userId
  const subjectId =
    state.tutorProfiles
      .find((each) => each.tutorId === ids.tutorId)
      ?.offerings.find((each) => each.id === ids.offeringId)?.subjectId ?? ''
  return {
    tutorName: nameOf(ids.tutorId),
    studentName: nameOf(ids.studentId),
    subject: CATALOGUE.subjects.find((each) => each.id === subjectId) ?? {
      id: subjectId,
      name: subjectId,
    },
    level: CATALOGUE.levels.find((each) => each.id === ids.levelId) ?? {
      id: ids.levelId,
      name: ids.levelId,
    },
  }
}
