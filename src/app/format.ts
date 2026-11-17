import { TIME_ZONE } from '@/config'

/** Polish display formatting. Times and dates always use TIME_ZONE. */

export function formatRating(rating: number): string {
  return rating.toLocaleString('pl-PL', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

/** "1 opinia", "2 opinie", "5 opinii", "22 opinie"… */
export function formatReviewCount(count: number): string {
  const lastDigit = count % 10
  const lastTwo = count % 100
  const word =
    count === 1
      ? 'opinia'
      : lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)
        ? 'opinie'
        : 'opinii'
  return `${String(count)} ${word}`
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

/** "180 zł", "67,50 zł" */
export function formatPrice(pln: number): string {
  return `${pln.toLocaleString('pl-PL', {
    minimumFractionDigits: Number.isInteger(pln) ? 0 : 2,
    maximumFractionDigits: 2,
  })} zł`
}
