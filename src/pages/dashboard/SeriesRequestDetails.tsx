import { useId } from 'react'
import { CalendarSync } from 'lucide-react'
import { formatLessonTime, formatSeriesRange, formatSeriesWeekly } from '@/app/format'
import type { LessonRequestView } from '@/domain/requests'
import type { Role } from '@/domain/tutors'

/**
 * A Lesson Series request's weekly pattern and, for the tutor, the dates
 * that clash with their lessons and would be skipped on approval.
 */
export function SeriesRequestDetails({
  request,
  side,
}: {
  request: LessonRequestView
  side: Role
}) {
  const clashesId = useId()
  if (request.series === undefined) return null
  const clashes = request.clashingStarts ?? []

  return (
    <div className="mt-1 text-sm">
      <p className="flex items-center gap-1.5 font-medium text-primary">
        <CalendarSync className="size-4" aria-hidden />
        Cykl cotygodniowy
      </p>
      <p>{formatSeriesWeekly(request.start, request.length)}</p>
      <p>{formatSeriesRange(request.series.firstDate, request.series.endDate)}</p>
      {side === 'tutor' && clashes.length > 0 && (
        <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
          <p id={clashesId} className="font-medium">
            Terminy kolidujące z Twoimi lekcjami
          </p>
          <ul aria-labelledby={clashesId} className="mt-1 list-disc pl-5">
            {clashes.map((start) => (
              <li key={start}>{formatLessonTime(start, request.length)}</li>
            ))}
          </ul>
          <p className="mt-1 text-xs">
            Po akceptacji te terminy zostaną pominięte. Możecie je później przełożyć za
            porozumieniem.
          </p>
        </div>
      )}
    </div>
  )
}
