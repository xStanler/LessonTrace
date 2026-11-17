import { DomainError } from '@/domain/errors'
import type { LessonView } from '@/domain/lessons'
import { requireSessionUser } from './actor'
import { lessonViewOf } from './lessons'
import type { MockState } from './store'

/**
 * The placeholder lesson room: open to the lesson's tutor and student while
 * the lesson is scheduled (until it ends). Other users' lessons are reported
 * as not found.
 */
export function enterLessonRoom(state: MockState, now: string, lessonId: string): LessonView {
  const user = requireSessionUser(state)
  const lesson = state.lessons.find(
    (each) => each.id === lessonId && (each.tutorId === user.id || each.studentId === user.id),
  )
  if (lesson === undefined) throw new DomainError('not-found', `No lesson ${lessonId}`)
  const view = lessonViewOf(state, now, lesson)
  if (view.status !== 'scheduled') {
    throw new DomainError('lesson-not-scheduled', `Lesson ${lessonId} is ${view.status}`)
  }
  return view
}
