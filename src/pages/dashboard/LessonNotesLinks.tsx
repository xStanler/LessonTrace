import { Highlighter } from 'lucide-react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { lessonNotesUrl, quizResultUrl, quizUrl } from '@/app/paths'
import type { LessonView } from '@/domain/lessons'
import type { Role } from '@/domain/tutors'

/** Everything here was made by the AI, so it wears the highlighter: soft for reading, full for the Quiz to take. */
const notesClass = cn(buttonVariants({ size: 'sm' }), 'bg-ai-soft text-ai-text hover:bg-ai/30')
const quizClass = buttonVariants({ variant: 'ai', size: 'sm' })

/**
 * Links from a completed past lesson to its Lesson Notes and, when it was
 * recorded, its Quiz (for the student) or Quiz Result (for the tutor). The
 * Lesson Notes page explains when a lesson has none.
 */
export function LessonNotesLinks({ lesson, side }: { lesson: LessonView; side: Role }) {
  if (lesson.status !== 'completed') return null
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Link to={lessonNotesUrl(lesson.id)} className={notesClass}>
        <Highlighter data-icon="inline-start" aria-hidden />
        Notatki z lekcji
      </Link>
      {!lesson.recorded ? null : side === 'student' ? (
        <Link to={quizUrl(lesson.id)} className={quizClass}>
          Quiz
        </Link>
      ) : (
        <Link to={quizResultUrl(lesson.id)} className={notesClass}>
          Wynik quizu
        </Link>
      )}
    </div>
  )
}
