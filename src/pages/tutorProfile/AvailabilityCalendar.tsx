import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDateRange, formatDay, formatShortDay, formatTimeRange } from '@/app/format'
import { Skeleton, WeekSkeleton } from '@/components/Skeleton'
import { Button } from '@/components/ui/button'
import type { CalendarDay } from '@/domain/calendar'
import { cn } from '@/lib/utils'
import { useDataSourceQuery } from '@/app/useDataSourceQuery'

/**
 * The tutor's weekly calendar: free time inside Availability and booked
 * lessons, paged week by week within the booking horizon.
 */
export function AvailabilityCalendar({ tutorId }: { tutorId: string }) {
  const [weekStart, setWeekStart] = useState<string | undefined>(undefined)
  const week = useDataSourceQuery(
    (ds) => ds.getTutorCalendarWeek({ tutorId, weekStart }),
    [tutorId, weekStart],
  )
  const loaded = week.status === 'loaded' ? week.value : null
  const firstDay = loaded?.days[0]
  const lastDay = loaded?.days[6]

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Poprzedni tydzień"
          disabled={loaded?.previousWeekStart == null}
          onClick={() => {
            if (loaded?.previousWeekStart) setWeekStart(loaded.previousWeekStart)
          }}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <p className="text-center text-sm font-medium" aria-live="polite">
          {firstDay && lastDay ? (
            formatDateRange(firstDay.date, lastDay.date)
          ) : (
            <>
              <span className="sr-only">Wczytujemy…</span>
              <Skeleton className="mx-auto h-4 w-44" />
            </>
          )}
        </p>
        <Button
          variant="outline"
          size="icon"
          aria-label="Następny tydzień"
          disabled={loaded?.nextWeekStart == null}
          onClick={() => {
            if (loaded?.nextWeekStart) setWeekStart(loaded.nextWeekStart)
          }}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>

      {week.status === 'refused' ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Ten tydzień jest poza okresem rezerwacji.
        </p>
      ) : week.status === 'loading' ? (
        <WeekSkeleton />
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7 lg:gap-2">
          {loaded?.days.map((day) => <Day key={day.date} day={day} />)}
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Godziny podane są w czasie polskim. Zajęte terminy nie pokazują, kto je zarezerwował.
      </p>
    </div>
  )
}

function Day({ day }: { day: CalendarDay }) {
  const label = formatDay(day.date)
  return (
    <div className="rounded-lg border bg-card p-3 text-card-foreground lg:p-2">
      <p className="text-sm font-medium first-letter:uppercase">
        <span className="lg:hidden">{label}</span>
        <span className="tabular-nums max-lg:hidden" title={label}>
          {formatShortDay(day.date)}
        </span>
      </p>
      {day.slots.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">Brak terminów</p>
      ) : (
        <ul aria-label={label} className="mt-2 grid gap-1.5">
          {day.slots.map((slot) => (
            <li
              key={slot.start}
              className={cn(
                'flex flex-wrap items-baseline justify-between gap-x-2 rounded-md border px-2 py-1 text-xs',
                slot.status === 'free'
                  ? 'border-primary/30 bg-primary/10 text-foreground'
                  : 'border-transparent bg-muted text-muted-foreground',
              )}
            >
              <span className="font-medium tabular-nums">
                {formatTimeRange(slot.start, slot.end)}
              </span>
              <span>{slot.status === 'free' ? 'Wolne' : 'Zajęte'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
