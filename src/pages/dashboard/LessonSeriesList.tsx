import type { ReactNode } from 'react'
import { Link } from 'react-router'
import {
  formatLessonTime,
  formatPrice,
  formatSeriesPattern,
  formatSeriesRange,
  formatWeeks,
} from '@/app/format'
import { BOOKING_HORIZON_WEEKS } from '@/domain/policy'
import { tutorProfileUrl } from '@/app/paths'
import { StatusPill, type StatusLook } from '@/components/StatusPill'
import type { LessonSeriesStatus, LessonSeriesView } from '@/domain/lessons'
import type { Role } from '@/domain/tutors'
import { ListSkeleton } from '@/components/Skeleton'
import { motion } from 'motion/react'
import { fadeIn } from '@/app/motion'

const statusLooks: Partial<Record<LessonSeriesStatus, StatusLook>> = {
  ended: { label: 'Cykl dobiegł końca' },
  cancelled: { label: 'Cykl zakończony' },
}

/**
 * Lesson Series with the other side, the weekly pattern, the next lesson,
 * how many are scheduled and the dates skipped because they clashed.
 */
export function LessonSeriesList({
  series,
  side,
  empty,
  skippedDateAction,
  actions,
}: {
  series: LessonSeriesView[] | null
  side: Role
  empty: string
  /** What can be done about each skipped date, e.g. proposing a time to fill it. */
  skippedDateAction?: (series: LessonSeriesView, skippedStart: string) => ReactNode
  /** Extra buttons shown under each series, e.g. cancelling it. */
  actions?: (series: LessonSeriesView) => ReactNode
}) {
  if (series === null) return <ListSkeleton />
  if (series.length === 0) return <p>{empty}</p>

  return (
    <motion.ul className="mt-1 grid gap-3" {...fadeIn}>
      {series.map((each) => {
        const next = each.upcomingLessons.at(0)
        const active = each.status === 'active'
        const statusLook = statusLooks[each.status]
        return (
          <li
            key={each.id}
            aria-label={`${side === 'student' ? each.tutorName : each.studentName}, ${each.subject.name}, ${formatSeriesPattern(each.series.firstDate, each.series.time, each.length)}`}
            className="rounded-2xl border bg-card p-5 text-card-foreground"
          >
            {side === 'student' ? (
              <Link
                to={tutorProfileUrl(each.tutorId)}
                className="text-base font-semibold text-foreground underline-offset-4 hover:underline"
              >
                {each.tutorName}
              </Link>
            ) : (
              <p className="text-base font-semibold text-foreground">{each.studentName}</p>
            )}
            {statusLook !== undefined && (
              <StatusPill look={statusLook} className="mt-1 inline-block" />
            )}
            <p className="mt-1 text-sm">{`${each.subject.name} · ${each.level.name}`}</p>
            <p className="text-sm">
              {formatSeriesPattern(each.series.firstDate, each.series.time, each.length)}
            </p>
            <p className="text-sm">{formatSeriesRange(each.series.firstDate, each.series.endDate)}</p>
            <p className="text-sm text-muted-foreground">
              {`${String(each.length)} min · ${formatPrice(each.price)} za lekcję`}
            </p>
            <p className="mt-2 text-sm">
              {next === undefined
                ? 'Brak zaplanowanych lekcji.'
                : `Następna lekcja: ${formatLessonTime(next.start, next.length)}`}
            </p>
            <p className="text-sm text-muted-foreground">
              {`Zaplanowane lekcje: ${String(each.upcomingLessons.length)}`}
            </p>
            {active && each.series.endDate === null && (
              <p className="text-xs text-muted-foreground">
                {`Kolejne lekcje pojawiają się w grafiku na bieżąco, do ${formatWeeks(BOOKING_HORIZON_WEEKS)} naprzód.`}
              </p>
            )}
            {each.series.skippedStarts.length > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">
                {`Pominięte terminy: ${each.series.skippedStarts
                  .map((start) => formatLessonTime(start, each.length))
                  .join('; ')}`}
              </p>
            )}
            {active &&
              skippedDateAction !== undefined &&
              each.series.skippedStarts.map((start) => (
                <div key={start}>{skippedDateAction(each, start)}</div>
              ))}
            {actions?.(each)}
          </li>
        )
      })}
    </motion.ul>
  )
}
