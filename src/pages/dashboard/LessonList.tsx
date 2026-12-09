import type { ReactNode } from 'react'
import { Video } from 'lucide-react'
import { Link } from 'react-router'
import { formatDateTile, formatLessonTime, formatPrice } from '@/app/format'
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
          className: 'mt-4',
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
    <motion.ul className="grid gap-3" {...fadeIn}>
      {lessons.map((lesson) => (
        <li
          key={lesson.id}
          aria-label={`${side === 'student' ? lesson.tutorName : lesson.studentName}, ${lesson.subject.name}, ${formatLessonTime(lesson.start, lesson.length)}`}
          className="rounded-2xl border bg-card p-5 text-card-foreground"
        >
          <div className="flex gap-4">
            <DateTile iso={lesson.start} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="text-base font-semibold text-foreground">{`${lesson.subject.name} · ${lesson.level.name}`}</p>
                {lesson.status !== 'scheduled' && (
                  <StatusPill look={statusLooks[lesson.status]} />
                )}
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">
                <span>{formatLessonTime(lesson.start, lesson.length)}</span>
                {' · '}
                {side === 'student' ? (
                  <Link
                    to={tutorProfileUrl(lesson.tutorId)}
                    className="text-foreground underline-offset-4 hover:underline"
                  >
                    {lesson.tutorName}
                  </Link>
                ) : (
                  <span className="text-foreground">{lesson.studentName}</span>
                )}
              </p>
              <p className="text-sm text-muted-foreground tabular-nums">
                {`${String(lesson.length)} min · ${formatPrice(lesson.price)}`}
              </p>
            </div>
          </div>
          {actions?.(lesson)}
          {lesson.status === 'scheduled' && (
            <BeforeTheLesson lesson={lesson} next={lesson.id === nextId} />
          )}
        </li>
      ))}
    </motion.ul>
  )
}

/** A small calendar page: weekday, day and month, the way a planner shows a date. */
export function DateTile({ iso }: { iso: string }) {
  const { weekday, day, month } = formatDateTile(iso)
  return (
    <span
      aria-hidden
      className="flex w-12 shrink-0 flex-col items-center justify-center self-start rounded-xl bg-secondary py-1.5 text-secondary-foreground"
    >
      <span className="text-xs">{weekday}</span>
      <span className="font-heading text-xl leading-6 font-semibold tabular-nums">{day}</span>
      <span className="text-xs">{month}</span>
    </span>
  )
}
