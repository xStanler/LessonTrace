import { useState } from 'react'
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react'
import { Link } from 'react-router'
import { formatDateRange, formatShortDay, formatTime, localDateValue } from '@/app/format'
import { paths } from '@/app/paths'
import { RequireRole } from '@/app/RequireRole'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { WeekSkeleton } from '@/components/Skeleton'
import { Button, buttonVariants } from '@/components/ui/button'
import type { User } from '@/domain/tutors'
import { cn } from '@/lib/utils'

/** The tutor's week: Availability, scheduled lessons and requests waiting for an answer. */
export function TutorCalendarPage() {
  return (
    <RequireRole role="tutor" title="Kalendarz">
      {(user) => <TutorCalendar user={user} />}
    </RequireRole>
  )
}

const HOUR_HEIGHT = 56

interface Block {
  id: string
  /** Minutes since midnight. */
  from: number
  to: number
  title: string
  detail: string
  kind: 'recorded' | 'unrecorded' | 'request'
}

/** Minutes since midnight, Warsaw time, of "HH:MM" or an ISO instant. */
function minutesOf(value: string) {
  const [hours = '0', minutes = '0'] = (value.includes('T') ? formatTime(value) : value).split(':')
  return Number(hours) * 60 + Number(minutes)
}

function TutorCalendar({ user }: { user: User }) {
  const [weekStart, setWeekStart] = useState<string | undefined>(undefined)
  const data = loadedOrNull(
    useDataSourceQuery(
      async (ds) => {
        const [week, profile, lessons, requests] = await Promise.all([
          ds.getTutorCalendarWeek({ tutorId: user.id, weekStart }),
          ds.getOwnTutorProfile(),
          ds.listLessons(),
          ds.listLessonRequests(),
        ])
        return { week, profile, lessons, requests }
      },
      [user.id, weekStart],
    ),
  )

  if (data === null) return <WeekSkeleton />
  const { week, profile, lessons, requests } = data
  const first = week.days[0]?.date ?? ''
  const last = week.days[6]?.date ?? ''

  const days = week.days.map((day) => {
    const windows = profile.availability
      .filter((each) => each.weekday === day.weekday)
      .map((each) => ({ id: each.id, from: minutesOf(each.start), to: minutesOf(each.end) }))
    const blocks: Block[] = []
    for (const lesson of lessons) {
      if (lesson.status !== 'scheduled' && lesson.status !== 'completed') continue
      if (localDateValue(lesson.start) !== day.date) continue
      const from = minutesOf(lesson.start)
      blocks.push({
        id: lesson.id,
        from,
        to: from + lesson.length,
        title: lesson.studentName,
        detail: `${lesson.subject.name} · ${lesson.level.name}${lesson.recorded ? '' : ' · bez nagrywania'}`,
        kind: lesson.recorded ? 'recorded' : 'unrecorded',
      })
    }
    for (const request of requests) {
      if (request.status !== 'pending' || localDateValue(request.start) !== day.date) continue
      const from = minutesOf(request.start)
      blocks.push({
        id: request.id,
        from,
        to: from + request.length,
        title: `Prośba: ${request.studentName}`,
        detail: request.subject.name,
        kind: 'request',
      })
    }
    return { day, windows, blocks }
  })

  const edges = days.flatMap(({ windows, blocks }) => [...windows, ...blocks].flatMap((each) => [each.from, each.to]))
  const startHour = Math.min(8, ...edges.map((each) => Math.floor(each / 60)))
  const endHour = Math.max(20, ...edges.map((each) => Math.ceil(each / 60)))
  const hours = Array.from({ length: endHour - startHour }, (_, index) => startHour + index)
  const offset = (minutes: number) => ((minutes - startHour * 60) / 60) * HOUR_HEIGHT

  return (
    <div className="mt-2 grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Poprzedni tydzień"
          disabled={week.previousWeekStart === null}
          onClick={() => {
            setWeekStart(week.previousWeekStart ?? undefined)
          }}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setWeekStart(undefined)
          }}
        >
          Dziś
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label="Następny tydzień"
          disabled={week.nextWeekStart === null}
          onClick={() => {
            setWeekStart(week.nextWeekStart ?? undefined)
          }}
        >
          <ChevronRight aria-hidden />
        </Button>
        <p className="ml-2 font-heading text-lg font-semibold" aria-live="polite">
          {formatDateRange(first, last)}
        </p>
        <Link to={paths.tutorProfileEditor} className={cn(buttonVariants({ variant: 'outline' }), 'ml-auto')}>
          <Clock data-icon="inline-start" aria-hidden />
          Edytuj dostępność
        </Link>
      </div>

      <ul aria-label="Legenda" className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3.5 rounded-sm border border-dashed border-success bg-success-soft" />
          Dostępność
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3.5 rounded-sm bg-primary" />
          Lekcja nagrywana
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3.5 rounded-sm bg-muted" />
          Bez nagrywania
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-3.5 rounded-sm border-[1.5px] border-dashed border-warning" />
          Prośba czeka na odpowiedź
        </li>
      </ul>

      <div className="overflow-x-auto rounded-[22px] border bg-card">
        <div className="grid min-w-[760px] grid-cols-[56px_repeat(7,minmax(0,1fr))]">
          <div />
          {days.map(({ day }) => (
            <p key={day.date} className="border-l py-3 text-center text-sm font-semibold capitalize">
              {formatShortDay(day.date)}
            </p>
          ))}

          <div className="relative border-t" style={{ height: hours.length * HOUR_HEIGHT }}>
            {hours.map((hour, index) => (
              <span
                key={hour}
                className="absolute right-2 -translate-y-1/2 text-[11px] text-muted-foreground tabular-nums"
                style={{ top: index * HOUR_HEIGHT }}
              >
                {index === 0 ? '' : `${String(hour)}:00`}
              </span>
            ))}
          </div>
          {days.map(({ day, windows, blocks }) => (
            <section
              key={day.date}
              aria-label={formatShortDay(day.date)}
              className="relative border-t border-l"
              style={{
                height: hours.length * HOUR_HEIGHT,
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${String(HOUR_HEIGHT - 1)}px, var(--border) ${String(HOUR_HEIGHT - 1)}px ${String(HOUR_HEIGHT)}px)`,
              }}
            >
              {windows.map((each) => (
                <div
                  key={each.id}
                  aria-hidden
                  className="absolute inset-x-1 rounded-lg border border-dashed border-success/60 bg-success-soft/60"
                  style={{ top: offset(each.from), height: offset(each.to) - offset(each.from) }}
                />
              ))}
              <ul>
                {blocks.map((block) => (
                  <li
                    key={block.id}
                    className={cn(
                      'absolute inset-x-1.5 overflow-hidden rounded-lg px-2 py-1 text-[12px] leading-tight',
                      block.kind === 'recorded' && 'bg-primary text-primary-foreground',
                      block.kind === 'unrecorded' && 'bg-muted text-foreground',
                      block.kind === 'request' && 'border-[1.5px] border-dashed border-warning bg-card text-foreground',
                    )}
                    style={{ top: offset(block.from) + 1, height: offset(block.to) - offset(block.from) - 2 }}
                  >
                    <p className="font-semibold tabular-nums">{`${formatClock(block.from)}–${formatClock(block.to)}`}</p>
                    <p className="truncate">{block.title}</p>
                    <p className="truncate opacity-80">{block.detail}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

function formatClock(minutes: number) {
  return `${String(Math.floor(minutes / 60))}:${String(minutes % 60).padStart(2, '0')}`
}
