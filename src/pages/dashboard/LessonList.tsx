import type { ReactNode } from 'react'
import { Video } from 'lucide-react'
import { Link } from 'react-router'
import { formatLessonTime, formatPrice } from '@/app/format'
import { lessonRoomUrl, tutorProfileUrl } from '@/app/paths'
import { RecordingWarning } from '@/components/RecordingWarning'
import { StatusPill, type StatusLook } from '@/components/StatusPill'
import { buttonVariants } from '@/components/ui/button'
import type { LessonStatus, LessonView } from '@/domain/lessons'
import type { Role } from '@/domain/tutors'
import { ListSkeleton } from '@/components/Skeleton'
import { motion } from 'motion/react'
import { fadeIn } from '@/app/motion'

const statusLooks: Record<LessonStatus, StatusLook> = {
  scheduled: { label: 'Zaplanowana' },
  completed: { label: 'Zakończona' },
  cancelled: { label: 'Odwołana' },
  'late-cancelled': { label: 'Odwołana w ostatniej chwili' },
  'no-show': { label: 'Nieobecność ucznia' },
}

/**
 * An upcoming lesson's Recording Consent warning and its "Join lesson" link,
 * filled only for the next lesson so the accent marks one action per list.
 */
function BeforeTheLesson({ lesson, next }: { lesson: LessonView; next: boolean }) {
  return (
    <>
      {!lesson.recorded && <RecordingWarning className="mt-2" />}
      <Link
        to={lessonRoomUrl(lesson.id)}
        className={buttonVariants({
          variant: next ? 'default' : 'outline',
          size: 'sm',
          className: 'mt-3',
        })}
      >
        <Video aria-hidden />
        Dołącz do lekcji
      </Link>
    </>
  )
}

/** Lessons in time order, each with the other side, Offering, time and price. */
export function LessonList({
  lessons,
  side,
  empty,
  actions,
}: {
  lessons: LessonView[] | null
  side: Role
  empty: string
  /** Extra links or buttons shown under each lesson. */
  actions?: (lesson: LessonView) => ReactNode
}) {
  if (lessons === null) return <ListSkeleton />
  if (lessons.length === 0) return <p>{empty}</p>
  const nextId = lessons.find((lesson) => lesson.status === 'scheduled')?.id

  return (
    <motion.ul className="mt-1 grid gap-3" {...fadeIn}>
      {lessons.map((lesson) => (
        <li
          key={lesson.id}
          aria-label={`${side === 'student' ? lesson.tutorName : lesson.studentName}, ${lesson.subject.name}, ${formatLessonTime(lesson.start, lesson.length)}`}
          className="rounded-lg border bg-background p-3 text-foreground"
        >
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
              <StatusPill look={statusLooks[lesson.status]} />
            )}
          </div>
          <p className="mt-1 text-sm">{`${lesson.subject.name} · ${lesson.level.name}`}</p>
          <p className="text-sm">{formatLessonTime(lesson.start, lesson.length)}</p>
          <p className="text-sm text-muted-foreground">
            {`${String(lesson.length)} min · ${formatPrice(lesson.price)}`}
          </p>
          {actions?.(lesson)}
          {lesson.status === 'scheduled' && (
            <BeforeTheLesson lesson={lesson} next={lesson.id === nextId} />
          )}
        </li>
      ))}
    </motion.ul>
  )
}
