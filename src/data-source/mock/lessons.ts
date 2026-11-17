import { addMinutes } from '@/data-source/localTime'
import type { Lesson, LessonStatus, LessonView } from '@/domain/lessons'
import { requireSessionUser } from './actor'
import { canMarkNoShow, cancellationOptionFor } from './cancellationPolicy'
import { namesOf } from './names'
import { isRecorded } from './recording'
import type { MockState } from './store'

/**
 * A Lesson's status at `now`: a scheduled lesson whose end has passed is
 * completed. Worked out on every read; nothing runs in the background.
 */
export function lessonStatusAt(lesson: Lesson, now: string): LessonStatus {
  if (lesson.status !== 'scheduled') return lesson.status
  return addMinutes(lesson.start, lesson.length) <= now ? 'completed' : 'scheduled'
}

/**
 * A Lesson as its tutor or student sees it at `now`, with what the session
 * user may do with it.
 */
export function lessonViewOf(state: MockState, now: string, lesson: Lesson): LessonView {
  return {
    ...lesson,
    status: lessonStatusAt(lesson, now),
    ...namesOf(state, lesson),
    recorded: isRecorded(state, lesson),
    cancellation: cancellationOptionFor(state, now, lesson),
    canMarkNoShow: canMarkNoShow(state, now, lesson),
  }
}

/** The session user's lessons as a tutor or a student, in time order. */
export function listLessons(state: MockState, now: string): LessonView[] {
  const user = requireSessionUser(state)
  return state.lessons
    .filter(
      (each) =>
        (user.roles.includes('student') && each.studentId === user.id) ||
        (user.roles.includes('tutor') && each.tutorId === user.id),
    )
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((each) => lessonViewOf(state, now, each))
}
