import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { formatLessonTime, formatPrice } from '@/app/format'
import { tutorProfileUrl } from '@/app/paths'
import type { LessonStatus, LessonView } from '@/domain/lessons'

const statusLabels: Record<LessonStatus, string> = {
  scheduled: 'Zaplanowana',
  completed: 'Zakończona',
  cancelled: 'Odwołana',
  'late-cancelled': 'Odwołana w ostatniej chwili',
  'no-show': 'Nieobecność ucznia',
}

/** Lessons in time order, each with the other side, Offering, time and price. */
export function LessonList({
  lessons,
  side,
  empty,
  actions,
}: {
  lessons: LessonView[] | null
  side: 'student' | 'tutor'
  empty: string
  /** Extra links or buttons shown under each lesson. */
  actions?: (lesson: LessonView) => ReactNode
}) {
  if (lessons === null) return <p>Wczytujemy…</p>
  if (lessons.length === 0) return <p>{empty}</p>

  return (
    <ul className="mt-1 grid gap-3">
      {lessons.map((lesson) => (
        <li key={lesson.id} className="rounded-lg border bg-background p-3 text-foreground">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            {side === 'student' ? (
              <Link
                to={tutorProfileUrl(lesson.tutorId)}
                className="font-medium underline-offset-4 hover:underline"
              >
                {lesson.tutorName}
              </Link>
            ) : (
              <p className="font-medium">{lesson.studentName}</p>
            )}
            {lesson.status !== 'scheduled' && (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                {statusLabels[lesson.status]}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm">{`${lesson.subject.name} · ${lesson.level.name}`}</p>
          <p className="text-sm">{formatLessonTime(lesson.start, lesson.length)}</p>
          <p className="text-sm text-muted-foreground">
            {`${String(lesson.length)} min · ${formatPrice(lesson.price)}`}
          </p>
          {actions?.(lesson)}
        </li>
      ))}
    </ul>
  )
}
