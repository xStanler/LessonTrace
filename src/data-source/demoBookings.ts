import type { LateCancellationRequest } from '@/domain/cancellation'
import type { Booking, Lesson } from '@/domain/lessons'
import type { Notification } from '@/domain/notifications'
import { lessonPrice, type LessonRequest, type LessonRequestMessage } from '@/domain/requests'
import type { RescheduleProposal } from '@/domain/reschedule'
import type { LessonLength, Offering, Role, Weekday } from '@/domain/tutors'
import { addDays, addMinutes, localDateOf, localToInstant, mondayOf, weekdayOf } from './localTime'
import type { SeedTutorProfile } from './seed'

/**
 * The demo Students' bookings in progress, so every flow is visible as soon
 * as the demo opens: a weekly Lesson Series, upcoming single lessons to join,
 * pending Lesson Requests, a Counter-proposal, Reschedule Proposals from
 * both sides and a late-cancellation request, each with the Notification it would have sent. Dates are
 * relative to the clock's now; each time named here falls inside the
 * tutor's Availability.
 */

const HOUR = 60
const DAY = 24 * HOUR
/** Lessons are booked up to 8 weeks ahead (spec). */
const HORIZON = 8 * 7 * DAY

/** Who books what: a tutor's Offering (by index) at one Level and length. */
interface Pair {
  tutor: string
  student: string
  offeringIndex: number
  levelId: string
  length: LessonLength
}

/** When: the first of `weekdays` at least `daysAhead` days from today, at `time`. */
interface When {
  weekdays: Weekday[]
  daysAhead: number
  time: string
}

const JULIA_WITH_ANNA: Pair = { tutor: 'anna-kowalska', student: 'julia-zielinska', offeringIndex: 0, levelId: 'matura', length: 60 }

/** Single lessons already booked, coming up soon. */
const UPCOMING: { pair: Pair; when: When; reschedule?: { by: Role; text: string; hoursAgo: number } }[] = [
  {
    pair: { tutor: 'magdalena-kaminska', student: 'julia-zielinska', offeringIndex: 1, levelId: 'matura', length: 60 },
    when: { weekdays: [1, 4], daysAhead: 1, time: '15:00' },
    reschedule: { by: 'tutor', text: 'W tym terminie mam radę pedagogiczną. Czy pasuje Ci następny termin?', hoursAgo: 5 },
  },
  {
    pair: { tutor: 'michal-lewandowski', student: 'aleksandra-mazur', offeringIndex: 0, levelId: 'liceum', length: 60 },
    when: { weekdays: [2, 5], daysAhead: 3, time: '17:00' },
    reschedule: { by: 'student', text: 'Mam wtedy wycieczkę klasową. Czy możemy przesunąć lekcję?', hoursAgo: 20 },
  },
  {
    pair: { tutor: 'piotr-nowak', student: 'kacper-szymanski', offeringIndex: 0, levelId: 'e8', length: 60 },
    when: { weekdays: [2, 4], daysAhead: 1, time: '16:00' },
  },
]

/** Lesson Requests waiting for the tutor's answer. */
const PENDING: { pair: Pair; when: When; message: string | null; hoursAgo: number }[] = [
  {
    pair: { tutor: 'agnieszka-zielinska', student: 'julia-zielinska', offeringIndex: 1, levelId: 'matura', length: 60 },
    when: { weekdays: [1, 3, 5], daysAhead: 4, time: '18:00' },
    message: 'Dzień dobry, chciałabym poćwiczyć wypowiedzi ustne przed maturą.',
    hoursAgo: 3,
  },
  {
    pair: { tutor: 'anna-kowalska', student: 'aleksandra-mazur', offeringIndex: 0, levelId: 'liceum', length: 60 },
    when: { weekdays: [1], daysAhead: 4, time: '18:00' },
    message: 'Mam problem z funkcją kwadratową, przed sprawdzianem.',
    hoursAgo: 5,
  },
  {
    pair: { tutor: 'joanna-jankowska', student: 'kacper-szymanski', offeringIndex: 0, levelId: 'e8', length: 60 },
    when: { weekdays: [2, 4], daysAhead: 4, time: '15:00' },
    message: null,
    hoursAgo: 2,
  },
]

/** A request the tutor answered with a Counter-proposal, waiting for the student. */
const COUNTERED = {
  pair: { tutor: 'katarzyna-wisniewska', student: 'julia-zielinska', offeringIndex: 0, levelId: 'matura', length: 60 } satisfies Pair,
  when: { weekdays: [2], daysAhead: 4, time: '18:00' } satisfies When,
  message: 'Chcę poćwiczyć mówienie przed maturą ustną.',
  hoursAgo: 26,
  counter: {
    when: { weekdays: [5], daysAhead: 4, time: '09:00' } satisfies When,
    text: 'We wtorki mam już komplet. Może piątek rano?',
    hoursAgo: 2,
  },
}

/**
 * A lesson tomorrow evening, so always less than 2 days away, whose student
 * has asked the tutor for a Late Cancellation. Placed straight on the
 * calendar rather than inside Availability, so it exists whatever today is;
 * no other demo lesson of either side falls at that time.
 */
const LATE_CANCELLATION = {
  pair: { tutor: 'anna-kowalska', student: 'aleksandra-mazur', offeringIndex: 0, levelId: 'liceum', length: 60 } satisfies Pair,
  time: '19:00',
  message: 'Przepraszam, rozchorowałam się i jutro nie dam rady.',
  hoursAgo: 1,
}

const tutorId = (slug: string) => `tutor-${slug}`
const studentId = (slug: string) => `student-${slug}`
const idOf = (pair: Pair) => `${pair.student.split('-')[0] ?? pair.student}-${pair.tutor}`

/** The earlier of creation + 48 h and the lesson start − 2 days (spec). */
function expiryOf(createdAt: string, start: string): string {
  const afterCreation = addMinutes(createdAt, 2 * DAY)
  const beforeLesson = addMinutes(start, -2 * DAY)
  return afterCreation < beforeLesson ? afterCreation : beforeLesson
}

function nextOn(weekdays: Weekday[], from: string): string {
  let date = from
  while (!weekdays.includes(weekdayOf(date))) date = addDays(date, 1)
  return date
}

export function demoBookings(
  nowIso: string,
  tutorProfiles: SeedTutorProfile[],
): {
  lessons: Lesson[]
  bookings: Booking[]
  lessonRequests: LessonRequest[]
  rescheduleProposals: RescheduleProposal[]
  lateCancellationRequests: LateCancellationRequest[]
  notifications: Notification[]
} {
  const today = localDateOf(nowIso)
  const hoursAgo = (hours: number) => addMinutes(nowIso, -hours * HOUR)
  const startOf = ({ weekdays, daysAhead, time }: When) =>
    localToInstant(nextOn(weekdays, addDays(today, daysAhead)), time)
  const offeringOf = (pair: Pair): Offering => {
    const offering = tutorProfiles.find((each) => each.tutorId === tutorId(pair.tutor))
      ?.offerings[pair.offeringIndex]
    if (offering === undefined) throw new Error(`No Offering ${String(pair.offeringIndex)} of ${pair.tutor}`)
    return offering
  }
  const parties = (pair: Pair) => ({
    tutorId: tutorId(pair.tutor),
    studentId: studentId(pair.student),
    offeringId: offeringOf(pair).id,
    levelId: pair.levelId,
    length: pair.length,
  })
  const request = (
    id: string,
    pair: Pair,
    start: string,
    createdAt: string,
    message: string | null,
    rest: Partial<LessonRequest> = {},
  ): LessonRequest => ({
    id,
    ...parties(pair),
    start,
    price: lessonPrice(offeringOf(pair).hourlyRate, pair.length),
    message,
    messages: [],
    status: 'pending',
    createdAt,
    expiresAt: expiryOf(createdAt, start),
    ...rest,
  })
  const lesson = (id: string, pair: Pair, start: string, bookingId: string): Lesson => ({
    id,
    bookingId,
    ...parties(pair),
    start,
    price: lessonPrice(offeringOf(pair).hourlyRate, pair.length),
    status: 'scheduled',
    // Settled once started (only the series has past lessons; both of its
    // sides have Recording Consent).
    ...(start < nowIso ? { recorded: true } : {}),
  })
  const notify = (
    recipientId: string,
    rest: Omit<Notification, 'id' | 'recipientId' | 'read'> & { read?: boolean },
  ) => {
    notifications.push({
      id: `notification-demo-${String(notifications.length + 1)}`,
      recipientId,
      read: false,
      ...rest,
    })
  }

  const lessons: Lesson[] = []
  const bookings: Booking[] = []
  const lessonRequests: LessonRequest[] = []
  const rescheduleProposals: RescheduleProposal[] = []
  const lateCancellationRequests: LateCancellationRequest[] = []
  const notifications: Notification[] = []

  // Julia's weekly Lesson Series with Anna, Wednesdays 17:00, started two
  // weeks ago and running until cancelled: lessons up to the horizon.
  {
    const pair = JULIA_WITH_ANNA
    const time = '17:00'
    const firstDate = addDays(mondayOf(today), -14 + 2)
    const firstStart = localToInstant(firstDate, time)
    const requestedAt = addMinutes(firstStart, -7 * DAY)
    const seriesRequest = request(
      `lesson-request-${idOf(pair)}-series`,
      pair,
      firstStart,
      requestedAt,
      'Chciałabym co tydzień przygotowywać się do matury rozszerzonej.',
      { status: 'approved', series: { weekday: 3, time, firstDate, endDate: null } },
    )
    const bookingId = `booking-${idOf(pair)}-series`
    const horizonEnd = addMinutes(nowIso, HORIZON)
    let scheduledThrough = firstDate
    for (let date = firstDate; localToInstant(date, time) <= horizonEnd; date = addDays(date, 7)) {
      scheduledThrough = date
      lessons.push(lesson(`lesson-${idOf(pair)}-series-${date}`, pair, localToInstant(date, time), bookingId))
    }
    lessonRequests.push(seriesRequest)
    bookings.push({
      id: bookingId,
      kind: 'series',
      tutorId: tutorId(pair.tutor),
      studentId: studentId(pair.student),
      lessonRequestId: seriesRequest.id,
      createdAt: addMinutes(requestedAt, 3 * HOUR),
      series: { weekday: 3, time, firstDate, endDate: null, skippedStarts: [], scheduledThrough },
    })
  }

  for (const { pair, when, reschedule } of UPCOMING) {
    const start = startOf(when)
    const requestedAt = addMinutes(start, -10 * DAY)
    const booked = request(`lesson-request-${idOf(pair)}`, pair, start, requestedAt, null, { status: 'approved' })
    const bookingId = `booking-${idOf(pair)}`
    const lessonId = `lesson-${idOf(pair)}`
    lessonRequests.push(booked)
    bookings.push({
      id: bookingId,
      kind: 'single',
      tutorId: booked.tutorId,
      studentId: booked.studentId,
      lessonRequestId: booked.id,
      createdAt: addMinutes(requestedAt, 3 * HOUR),
    })
    lessons.push(lesson(lessonId, pair, start, bookingId))
    if (reschedule === undefined) continue

    // To the tutor's next Availability day after the lesson, same time.
    const proposed = localToInstant(nextOn(when.weekdays, addDays(localDateOf(start), 1)), when.time)
    const createdAt = hoursAgo(reschedule.hoursAgo)
    const message: LessonRequestMessage = { from: reschedule.by, text: reschedule.text, sentAt: createdAt }
    const proposal: RescheduleProposal = {
      id: `reschedule-proposal-${idOf(pair)}`,
      target: { kind: 'lesson', lessonId },
      ...parties(pair),
      proposedBy: reschedule.by,
      originalStart: start,
      start: proposed,
      messages: [message],
      status: 'pending',
      createdAt,
      lapsesAt: start < proposed ? start : proposed,
    }
    rescheduleProposals.push(proposal)
    notify(reschedule.by === 'tutor' ? proposal.studentId : proposal.tutorId, {
      type: 'reschedule-proposed',
      createdAt,
      rescheduleProposalId: proposal.id,
    })
  }

  for (const { pair, when, message, hoursAgo: sentHoursAgo } of PENDING) {
    const pending = request(`lesson-request-${idOf(pair)}`, pair, startOf(when), hoursAgo(sentHoursAgo), message)
    lessonRequests.push(pending)
    notify(pending.tutorId, { type: 'lesson-request-received', createdAt: pending.createdAt, lessonRequestId: pending.id })
  }

  {
    const { pair, when, message, counter } = COUNTERED
    const sentAt = hoursAgo(counter.hoursAgo)
    const counterStart = startOf(counter.when)
    const countered = request(`lesson-request-${idOf(pair)}`, pair, startOf(when), hoursAgo(COUNTERED.hoursAgo), message, {
      status: 'countered',
      counterProposal: { start: counterStart, sentAt },
      messages: [{ from: 'tutor', text: counter.text, sentAt }],
      expiresAt: expiryOf(sentAt, counterStart),
    })
    lessonRequests.push(countered)
    notify(countered.tutorId, {
      type: 'lesson-request-received',
      createdAt: countered.createdAt,
      lessonRequestId: countered.id,
      read: true,
    })
    notify(countered.studentId, { type: 'counter-proposal-received', createdAt: sentAt, lessonRequestId: countered.id })
  }

  {
    const { pair, time, message } = LATE_CANCELLATION
    const start = localToInstant(addDays(today, 1), time)
    const requestedAt = addMinutes(start, -10 * DAY)
    const booked = request(`lesson-request-${idOf(pair)}-late`, pair, start, requestedAt, null, { status: 'approved' })
    const bookingId = `booking-${idOf(pair)}-late`
    const lessonId = `lesson-${idOf(pair)}-late`
    lessonRequests.push(booked)
    bookings.push({
      id: bookingId,
      kind: 'single',
      tutorId: booked.tutorId,
      studentId: booked.studentId,
      lessonRequestId: booked.id,
      createdAt: addMinutes(requestedAt, 3 * HOUR),
    })
    lessons.push(lesson(lessonId, pair, start, bookingId))
    const late: LateCancellationRequest = {
      id: `late-cancellation-request-${idOf(pair)}`,
      lessonId,
      studentId: booked.studentId,
      tutorId: booked.tutorId,
      message,
      messages: [],
      status: 'pending',
      createdAt: hoursAgo(LATE_CANCELLATION.hoursAgo),
    }
    lateCancellationRequests.push(late)
    notify(late.tutorId, {
      type: 'late-cancellation-requested',
      createdAt: late.createdAt,
      lessonId,
      lateCancellationRequestId: late.id,
    })
  }

  return { lessons, bookings, lessonRequests, rescheduleProposals, lateCancellationRequests, notifications }
}
