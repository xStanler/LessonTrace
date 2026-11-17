import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { formatLessonTime, formatPrice, formatSeriesPattern, formatSeriesRange } from '@/app/format'
import { tutorProfileUrl } from '@/app/paths'
import type { LessonSeriesView } from '@/domain/lessons'

/**
 * Lesson Series with the other side, the weekly pattern, the next lesson,
 * how many are scheduled and the dates skipped because they clashed.
 */
export function LessonSeriesList({
  series,
  side,
  empty,
  skippedDateAction,
}: {
  series: LessonSeriesView[] | null
  side: 'student' | 'tutor'
  empty: string
  /** What can be done about each skipped date, e.g. proposing a time to fill it. */
  skippedDateAction?: (series: LessonSeriesView, skippedStart: string) => ReactNode
}) {
  if (series === null) return <p>Wczytujemy…</p>
  if (series.length === 0) return <p>{empty}</p>

  return (
    <ul className="mt-1 grid gap-3">
      {series.map((each) => {
        const next = each.upcomingLessons.at(0)
        return (
          <li key={each.id} className="rounded-lg border bg-background p-3 text-foreground">
            {side === 'student' ? (
              <Link
                to={tutorProfileUrl(each.tutorId)}
                className="font-medium underline-offset-4 hover:underline"
              >
                {each.tutorName}
              </Link>
            ) : (
              <p className="font-medium">{each.studentName}</p>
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
            {each.series.endDate === null && (
              <p className="text-xs text-muted-foreground">
                Kolejne lekcje pojawiają się w grafiku na bieżąco, do 8 tygodni naprzód.
              </p>
            )}
            {each.series.skippedStarts.length > 0 && (
              <p className="mt-1 text-sm text-muted-foreground">
                {`Pominięte terminy: ${each.series.skippedStarts
                  .map((start) => formatLessonTime(start, each.length))
                  .join('; ')}`}
              </p>
            )}
            {skippedDateAction !== undefined &&
              each.series.skippedStarts.map((start) => (
                <div key={start}>{skippedDateAction(each, start)}</div>
              ))}
          </li>
        )
      })}
    </ul>
  )
}
