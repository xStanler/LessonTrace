import { TIME_ZONE } from '@/config'
import type { Weekday } from '@/domain/tutors'

/**
 * Calendar arithmetic in the app's time zone (TIME_ZONE). Dates are local
 * "YYYY-MM-DD" strings and times "HH:MM"; instants are ISO timestamps.
 */

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

const partsFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

function localParts(epochMs: number) {
  const parts = Object.fromEntries(
    partsFormat.formatToParts(epochMs).map((part) => [part.type, part.value]),
  )
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  }
}

/** How far the time zone is ahead of UTC at an instant, in ms. */
function offsetAt(epochMs: number): number {
  const p = localParts(epochMs)
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asUtc - Math.floor(epochMs / 1000) * 1000
}

function parseDate(date: string): [number, number, number] {
  const [year = 0, month = 1, day = 1] = date.split('-').map(Number)
  return [year, month, day]
}

function formatDate(epochMsUtcMidnight: number): string {
  return new Date(epochMsUtcMidnight).toISOString().slice(0, 10)
}

/** The instant a local date and "HH:MM" time denote, as an ISO timestamp. */
export function localToInstant(date: string, time: string): string {
  const [year, month, day] = parseDate(date)
  const [hour = 0, minute = 0] = time.split(':').map(Number)
  const wallClock = Date.UTC(year, month - 1, day, hour, minute)
  let instant = wallClock - offsetAt(wallClock)
  instant = wallClock - offsetAt(instant)
  return new Date(instant).toISOString()
}

/** The local "HH:MM" time of an instant, ignoring seconds. */
export function localTimeOf(iso: string): string {
  const p = localParts(new Date(iso).getTime())
  return `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`
}

/** The local date of an instant. */
export function localDateOf(iso: string): string {
  const p = localParts(new Date(iso).getTime())
  return formatDate(Date.UTC(p.year, p.month - 1, p.day))
}

export function addDays(date: string, days: number): string {
  const [year, month, day] = parseDate(date)
  return formatDate(Date.UTC(year, month - 1, day) + days * DAY)
}

/** ISO weekday of a local date: 1 = Monday … 7 = Sunday. */
export function weekdayOf(date: string): Weekday {
  const [year, month, day] = parseDate(date)
  const sundayFirst = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return (sundayFirst === 0 ? 7 : sundayFirst) as Weekday
}

/** The Monday of the week a local date falls in. */
export function mondayOf(date: string): string {
  return addDays(date, 1 - weekdayOf(date))
}

export function addMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * MINUTE).toISOString()
}

/** The first instant at or after `iso` on the 15-minute booking grid. */
export function ceilToQuarterHour(iso: string): string {
  const quarter = 15 * MINUTE
  return new Date(Math.ceil(new Date(iso).getTime() / quarter) * quarter).toISOString()
}
