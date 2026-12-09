import { TIME_ZONE } from '@/config'

/** Polish display formatting. Times and dates always use TIME_ZONE. */

export function formatRating(rating: number): string {
  return rating.toLocaleString('pl-PL', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

/**
 * `count` with the Polish word form it takes: `one` for 1, `few` for 2–4
 * (but not 12–14), `many` otherwise, e.g. "1 opinia", "2 opinie", "5 opinii".
 */
function formatCount(count: number, [one, few, many]: [string, string, string]): string {
  const lastDigit = count % 10
  const lastTwo = count % 100
  const word =
    count === 1
      ? one
      : lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)
        ? few
        : many
  return `${String(count)} ${word}`
}

/** "1 opinia", "2 opinie", "5 opinii", "22 opinie"… */
export function formatReviewCount(count: number): string {
  return formatCount(count, ['opinia', 'opinie', 'opinii'])
}

/** "1 dzień", "2 dni" */
export function formatDays(count: number): string {
  return formatCount(count, ['dzień', 'dni', 'dni'])
}

/** "1 tydzień", "2 tygodnie", "8 tygodni" */
export function formatWeeks(count: number): string {
  return formatCount(count, ['tydzień', 'tygodnie', 'tygodni'])
}

/** "1 godzina", "24 godziny" */
export function formatHours(count: number): string {
  return formatCount(count, ['godzina', 'godziny', 'godzin'])
}

/** "1 minuta", "15 minut" */
export function formatMinutes(count: number): string {
  return formatCount(count, ['minuta', 'minuty', 'minut'])
}

/** "Ocena 4,5 (2 opinie)", or "Brak opinii". */
export function formatRatingSummary(rating: number | null, reviewCount: number): string {
  return rating === null
    ? 'Brak opinii'
    : `Ocena ${formatRating(rating)} (${formatReviewCount(reviewCount)})`
}

const timeFormat = new Intl.DateTimeFormat('pl-PL', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
})

/** "16:00–17:30" */
export function formatTimeRange(startIso: string, endIso: string): string {
  return `${timeFormat.format(new Date(startIso))}–${timeFormat.format(new Date(endIso))}`
}

/** A local "YYYY-MM-DD" date as an instant that falls on it in TIME_ZONE. */
function middayOf(date: string): Date {
  return new Date(`${date}T12:00:00Z`)
}

const dayFormat = new Intl.DateTimeFormat('pl-PL', {
  timeZone: TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})
const dayMonthFormat = new Intl.DateTimeFormat('pl-PL', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'long',
})
const yearFormat = new Intl.DateTimeFormat('pl-PL', { timeZone: TIME_ZONE, year: 'numeric' })

/** "czwartek, 5 marca" */
export function formatDay(date: string): string {
  return dayFormat.format(middayOf(date))
}

const shortWeekdayFormat = new Intl.DateTimeFormat('pl-PL', { timeZone: TIME_ZONE, weekday: 'short' })
const dayOfMonthFormat = new Intl.DateTimeFormat('pl-PL', { timeZone: TIME_ZONE, day: 'numeric' })

/** "czw. 5", for a narrow calendar column. */
export function formatShortDay(date: string): string {
  return `${shortWeekdayFormat.format(middayOf(date))} ${dayOfMonthFormat.format(middayOf(date))}`
}

/** "2 marca – 8 marca 2026" */
export function formatDateRange(firstDate: string, lastDate: string): string {
  return `${dayMonthFormat.format(middayOf(firstDate))} – ${dayMonthFormat.format(
    middayOf(lastDate),
  )} ${yearFormat.format(middayOf(lastDate))}`
}

/** "12 lutego 2026" */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('pl-PL', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(iso))
}

/** "17:00" */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso))
}

/** "poniedziałek, 9 marca, 17:00–18:30" for a lesson of `length` minutes. */
export function formatLessonTime(startIso: string, length: number): string {
  const end = new Date(new Date(startIso).getTime() + length * 60_000).toISOString()
  return `${dayFormat.format(new Date(startIso))}, ${formatTimeRange(startIso, end)}`
}

const dateTimeFormat = new Intl.DateTimeFormat('pl-PL', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

/** "4 marca, 10:00" */
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso))
}

const weekdayFormat = new Intl.DateTimeFormat('pl-PL', { timeZone: TIME_ZONE, weekday: 'long' })

/** "Co tydzień: poniedziałek, 17:00–18:00" for a series starting at `firstStartIso`. */
export function formatSeriesWeekly(firstStartIso: string, length: number): string {
  const end = new Date(new Date(firstStartIso).getTime() + length * 60_000).toISOString()
  return `Co tydzień: ${weekdayFormat.format(new Date(firstStartIso))}, ${formatTimeRange(firstStartIso, end)}`
}

/**
 * "Co tydzień: poniedziałek, 17:00–18:00" for a series whose first lesson is
 * on the local date `firstDate` at the local "HH:MM" `time`.
 */
export function formatSeriesPattern(firstDate: string, time: string, length: number): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  const endMinutes = (hours * 60 + minutes + length) % (24 * 60)
  const end = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`
  return `Co tydzień: ${weekdayFormat.format(middayOf(firstDate))}, ${time}–${end}`
}

/** "Od 9 marca 2026 do 30 marca 2026", or "Od 9 marca 2026 do odwołania". */
export function formatSeriesRange(firstDate: string, endDate: string | null): string {
  const from = `Od ${formatDate(middayOf(firstDate).toISOString())}`
  return endDate === null
    ? `${from} do odwołania`
    : `${from} do ${formatDate(middayOf(endDate).toISOString())}`
}

const isoDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** The local date of an instant as "YYYY-MM-DD", e.g. for a date input. */
export function localDateValue(iso: string): string {
  return isoDateFormat.format(new Date(iso))
}

/** "180 zł", "67,50 zł" */
export function formatPrice(pln: number): string {
  return `${pln.toLocaleString('pl-PL', {
    minimumFractionDigits: Number.isInteger(pln) ? 0 : 2,
    maximumFractionDigits: 2,
  })} zł`
}

/** "120 zł/h", "67,5 zł/h" */
export function formatHourlyRate(pln: number): string {
  return `${pln.toLocaleString('pl-PL')} zł/h`
}

/** "zł/h", the unit of an hourly rate, e.g. for a field label. */
export const HOURLY_RATE_UNIT = 'zł/h'

const notificationTimeFormat = new Intl.DateTimeFormat('pl-PL', {
  timeZone: TIME_ZONE,
  dateStyle: 'medium',
  timeStyle: 'short',
})

/** "2 mar 2026, 10:00", the short date and time of a Notification. */
export function formatShortDateTime(iso: string): string {
  return notificationTimeFormat.format(new Date(iso))
}

/** The parts of a calendar-page date tile: "wt", "16", "gru". */
export function formatDateTile(iso: string): { weekday: string; day: string; month: string } {
  const parts = new Intl.DateTimeFormat('pl-PL', {
    timeZone: TIME_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).formatToParts(new Date(iso))
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    (parts.find((each) => each.type === type)?.value ?? '').replace('.', '')
  return { weekday: part('weekday'), day: part('day'), month: part('month') }
}

/** "za 1 h 13 min", "za 25 min", or the day ("czwartek, 10 grudnia") when a day or more away. */
export function formatStartsIn(startIso: string, now: Date): string {
  const minutes = Math.round((new Date(startIso).getTime() - now.getTime()) / 60_000)
  if (minutes <= 0) return 'teraz'
  if (minutes < 60) return `za ${String(minutes)} min`
  if (minutes < 24 * 60) {
    const rest = minutes % 60
    return `za ${String(Math.floor(minutes / 60))} h${rest > 0 ? ` ${String(rest)} min` : ''}`
  }
  return dayFormat.format(new Date(startIso))
}

/** "wtorek, 8 grudnia" */
export function formatToday(now: Date): string {
  return new Intl.DateTimeFormat('pl-PL', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' }).format(now)
}
