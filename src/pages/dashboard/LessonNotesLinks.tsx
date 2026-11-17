import { Link } from 'react-router'
import { lessonNotesUrl, quizResultUrl, quizUrl } from '@/app/paths'
import type { LessonView } from '@/domain/lessons'
import type { Role } from '@/domain/tutors'

const linkClass = 'text-primary underline-offset-4 hover:underline'

/**
 * Links from a completed past lesson to its Lesson Notes and, when it was
 * recorded, its Quiz (for the student) or Quiz Result (for the tutor). The
 * Lesson Notes page explains when a lesson has none.
 */
export function LessonNotesLinks({ lesson, side }: { lesson: LessonView; side: Role }) {
  if (lesson.status !== 'completed') return null
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
      <Link to={lessonNotesUrl(lesson.id)} className={linkClass}>
        Notatki z lekcji
      </Link>
      {!lesson.recorded ? null : side === 'student' ? (
        <Link to={quizUrl(lesson.id)} className={linkClass}>
          Quiz
        </Link>
      ) : (
        <Link to={quizResultUrl(lesson.id)} className={linkClass}>
          Wynik quizu
        </Link>
      )}
    </div>
  )
}
