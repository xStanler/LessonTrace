import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { motion } from 'motion/react'
import {
  formatDateRange,
  formatDay,
  formatDays,
  formatTime,
  formatWeeks,
} from '@/app/format'
import { enter, feedback } from '@/app/motion'
import { useMediaQuery } from '@/app/useMediaQuery'
import { useDataSourceQuery } from '@/app/useDataSourceQuery'
import { Skeleton } from '@/components/Skeleton'
import { Button } from '@/components/ui/button'
import { BOOKING_HORIZON_WEEKS, MINIMUM_NOTICE_DAYS } from '@/domain/policy'
import type { RequestableStartsDay, RequestableStartsWeek } from '@/domain/requests'
import type { LessonLength } from '@/domain/tutors'
import { cn } from '@/lib/utils'

/** Wider than this, times are pills; narrower (phones), a scroll wheel. */
const DESKTOP_QUERY = '(min-width: 640px)'

/**
 * The booking form's start time picker, a week at a time: a strip of the
 * week's days, then the chosen day's start times, as pills grouped by part
 * of the day on desktop and as an iOS-style wheel on phones.
 */
export function StartPicker({
  tutorId,
  length,
  start,
  onPick,
}: {
  tutorId: string
  length: LessonLength
  start: string | null
  onPick: (start: string) => void
}) {
  const desktop = useMediaQuery(DESKTOP_QUERY, true)
  const [weekStart, setWeekStart] = useState<string | undefined>(undefined)
  const [chosenDay, setChosenDay] = useState<string | null>(null)
  const week = useDataSourceQuery(
    (ds) => ds.getRequestableStarts({ tutorId, length, weekStart }),
    [tutorId, length, weekStart],
  )
  const loaded = week.status === 'loaded' ? week.value : null

  // The chosen day if it still has times, else the day of the picked start,
  // else the week's first day with times.
  const freeDays = loaded?.days.filter((day) => day.starts.length > 0) ?? []
  const day =
    freeDays.find((each) => each.date === chosenDay) ??
    freeDays.find((each) => start !== null && each.starts.includes(start)) ??
    freeDays.at(0) ??
    null

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Termin</legend>
      <WeekNav
        week={loaded}
        onWeek={(next) => {
          setWeekStart(next)
          setChosenDay(null)
        }}
      />

      {loaded === null ? (
        <Skeleton className="mt-4 h-20 w-full rounded-xl" />
      ) : (
        <DayStrip days={loaded.days} selected={day?.date ?? null} onSelect={setChosenDay} />
      )}

      {loaded !== null && day === null && (
        <p className="mt-4 text-sm text-muted-foreground">
          W tym tygodniu nie ma wolnych terminów. Sprawdź następny tydzień.
        </p>
      )}
      {day !== null &&
        (desktop ? (
          <TimePills key={day.date} day={day} start={start} onPick={onPick} />
        ) : (
          <TimeWheel key={day.date} day={day} start={start} onPick={onPick} />
        ))}

      <p className="mt-4 text-xs text-muted-foreground">
        {`Godziny w czasie polskim. Prośbę wyślesz najwcześniej ${formatDays(MINIMUM_NOTICE_DAYS)} i najpóźniej ${formatWeeks(BOOKING_HORIZON_WEEKS)} przed lekcją. Terminy, o które proszą już inni uczniowie, wciąż możesz wybrać.`}
      </p>
    </fieldset>
  )
}

function WeekNav({
  week,
  onWeek,
}: {
  week: RequestableStartsWeek | null
  onWeek: (weekStart: string) => void
}) {
  const first = week?.days[0]
  const last = week?.days[6]
  const arrow =
    'flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-30'
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="text-sm font-medium" aria-live="polite">
        {first && last ? (
          formatDateRange(first.date, last.date)
        ) : (
          <>
            <span className="sr-only">Wczytujemy…</span>
            <Skeleton className="h-4 w-44" />
          </>
        )}
      </p>
      <div className="flex gap-1">
        <button
          type="button"
          aria-label="Poprzedni tydzień"
          disabled={week?.previousWeekStart == null}
          onClick={() => {
            if (week?.previousWeekStart) onWeek(week.previousWeekStart)
          }}
          className={arrow}
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Następny tydzień"
          disabled={week?.nextWeekStart == null}
          onClick={() => {
            if (week?.nextWeekStart) onWeek(week.nextWeekStart)
          }}
          className={arrow}
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}

const shortWeekday = new Intl.DateTimeFormat('pl-PL', { weekday: 'short', timeZone: 'UTC' })
const dayOfMonth = new Intl.DateTimeFormat('pl-PL', { day: 'numeric', timeZone: 'UTC' })

/**
 * The week's seven days as chips: a dot under days with free times, the
 * chosen day filled, the fill sliding across when another day is chosen.
 */
function DayStrip({
  days,
  selected,
  onSelect,
}: {
  days: RequestableStartsDay[]
  selected: string | null
  onSelect: (date: string) => void
}) {
  return (
    <div role="radiogroup" aria-label="Dzień" className="mt-3 grid grid-cols-7 gap-1">
      {days.map((day) => {
        // A calendar date as midday UTC, so the weekday and day can't shift.
        const midday = new Date(`${day.date}T12:00:00Z`)
        const free = day.starts.length > 0
        const isSelected = day.date === selected
        return (
          <button
            key={day.date}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={formatDay(day.date)}
            disabled={!free}
            onClick={() => {
              onSelect(day.date)
            }}
            className="group flex flex-col items-center gap-1 rounded-xl py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="text-xs text-muted-foreground group-disabled:opacity-50">
              {shortWeekday.format(midday)}
            </span>
            <span className="relative flex size-10 items-center justify-center">
              {isSelected && (
                <motion.span
                  layoutId="start-picker-day"
                  transition={feedback}
                  className="absolute inset-0 rounded-full bg-primary"
                />
              )}
              <span
                className={cn(
                  'relative text-lg tabular-nums transition-colors',
                  isSelected && 'font-semibold text-primary-foreground',
                  !isSelected && free && 'group-hover:text-primary',
                  !free && 'text-muted-foreground/50',
                )}
              >
                {dayOfMonth.format(midday)}
              </span>
            </span>
            <span
              aria-hidden
              className={cn('size-1 rounded-full', free && !isSelected ? 'bg-primary' : 'bg-transparent')}
            />
          </button>
        )
      })}
    </div>
  )
}

/** Parts of the day by start hour: from (inclusive) to before (exclusive). */
const dayParts = [
  { name: 'Rano', from: 0, before: 12 },
  { name: 'Popołudnie', from: 12, before: 17 },
  { name: 'Wieczór', from: 17, before: 24 },
]

/** The hour (0–23) of a start, in the app's time zone. */
function hourOf(start: string) {
  return Number(formatTime(start).slice(0, 2))
}

/** Desktop: the day's times as pills, grouped Rano / Popołudnie / Wieczór. */
function TimePills({
  day,
  start,
  onPick,
}: {
  day: RequestableStartsDay
  start: string | null
  onPick: (start: string) => void
}) {
  const groups = dayParts.map((part) => ({
    name: part.name,
    starts: day.starts.filter((each) => hourOf(each) >= part.from && hourOf(each) < part.before),
  }))

  return (
    <motion.div
      role="group"
      aria-label={formatDay(day.date)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={enter}
      className="mt-4 grid gap-4"
    >
      {groups
        .filter((group) => group.starts.length > 0)
        .map((group) => (
          <div key={group.name} role="group" aria-label={group.name}>
            <p className="mb-2 text-sm text-muted-foreground">{group.name}</p>
            <div className="flex flex-wrap gap-2">
              {group.starts.map((each) => {
                const selected = each === start
                return (
                  <button
                    key={each}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      onPick(each)
                    }}
                    className={cn(
                      'relative h-10 min-w-20 rounded-full border px-4 text-sm tabular-nums transition-[color,border-color,transform] outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]',
                      selected
                        ? 'border-primary font-medium text-primary-foreground'
                        : 'hover:border-primary/60 hover:text-primary',
                    )}
                  >
                    {selected && (
                      <motion.span
                        layoutId="start-picker-time"
                        transition={feedback}
                        className="absolute -inset-px rounded-full bg-primary"
                      />
                    )}
                    <span className="relative">{formatTime(each)}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
    </motion.div>
  )
}

const ROW = 40
const VISIBLE_ROWS = 5

/**
 * Phones: an iOS-style wheel of the day's times. Rows tilt and fade away
 * from the centre band; scrolling, tapping a row or the arrow keys move it.
 * The time under the band is only taken with the button below, so scrolling
 * past times never sends a visitor off to log in.
 */
function TimeWheel({
  day,
  start,
  onPick,
}: {
  day: RequestableStartsDay
  start: string | null
  onPick: (start: string) => void
}) {
  const wheel = useRef<HTMLDivElement>(null)
  const startIndex = Math.max(0, start === null ? 0 : day.starts.indexOf(start))
  const [scroll, setScroll] = useState(startIndex * ROW)
  const centred = Math.min(Math.max(Math.round(scroll / ROW), 0), day.starts.length - 1)
  const highlighted = day.starts[centred]

  // Opens on the picked time, or the day's first.
  useEffect(() => {
    wheel.current?.scrollTo({ top: startIndex * ROW })
    // Only when the wheel opens for a day; later picks move it by scrolling.
    // eslint-disable-next-line react-hooks/exhaustive-deps, react-x/exhaustive-deps
  }, [])

  function scrollTo(index: number) {
    const clamped = Math.min(Math.max(index, 0), day.starts.length - 1)
    wheel.current?.scrollTo({ top: clamped * ROW, behavior: 'smooth' })
  }

  const taken = highlighted === start
  const padding = ((VISIBLE_ROWS - 1) / 2) * ROW

  return (
    <div role="group" aria-label={formatDay(day.date)} className="mt-4 grid justify-items-center gap-3">
      <div className="relative w-full max-w-56">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-1/2 h-10 -translate-y-1/2 rounded-lg bg-muted"
        />
        <div
          ref={wheel}
          role="listbox"
          aria-label="Godzina rozpoczęcia"
          aria-activedescendant={`${day.date}-wheel-${String(centred)}`}
          tabIndex={0}
          onScroll={(event) => {
            setScroll(event.currentTarget.scrollTop)
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              scrollTo(centred + (event.key === 'ArrowDown' ? 1 : -1))
            }
            if (event.key === 'Enter') {
              event.preventDefault()
              onPick(highlighted)
            }
          }}
          className="relative snap-y snap-mandatory overflow-y-scroll rounded-lg outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-scrollbar]:hidden"
          style={{
            height: VISIBLE_ROWS * ROW,
            maskImage: 'linear-gradient(transparent, black 30%, black 70%, transparent)',
            perspective: '400px',
          }}
        >
          <div aria-hidden style={{ height: padding }} />
          {day.starts.map((each, index) => {
            const offset = (index * ROW - scroll) / ROW
            return (
              <div
                key={each}
                id={`${day.date}-wheel-${String(index)}`}
                role="option"
                aria-selected={index === centred}
                onClick={() => {
                  scrollTo(index)
                }}
                className={cn(
                  'flex h-10 cursor-pointer snap-center items-center justify-center text-xl tabular-nums',
                  index === centred ? 'font-medium text-foreground' : 'text-muted-foreground',
                )}
                style={{
                  transform: `rotateX(${String(Math.max(-60, Math.min(60, -offset * 20)))}deg)`,
                  opacity: Math.max(0.25, 1 - Math.abs(offset) * 0.3),
                }}
              >
                {formatTime(each)}
              </div>
            )
          })}
          <div aria-hidden style={{ height: padding }} />
        </div>
      </div>
      <Button
        type="button"
        variant={taken ? 'outline' : 'default'}
        className="h-10 w-full max-w-56"
        onClick={() => {
          onPick(highlighted)
        }}
      >
        {taken ? (
          <>
            <Check aria-hidden />
            Wybrano {formatTime(highlighted)}
          </>
        ) : (
          `Wybierz ${formatTime(highlighted)}`
        )}
      </Button>
    </div>
  )
}
