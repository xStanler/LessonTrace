import { describe, expect, it } from 'vitest'
import type { CreateLessonRequestInput } from '@/domain/requests'
import { availabilityWindow, lesson, offering, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

// The contract's default now, 2026-03-02T09:00Z, is Monday 10:00 in Warsaw
// (UTC+1 until 29 March, UTC+2 after). Anna teaches Mondays 16:00–20:00,
// Warsaw time.

const seedParts = {
  tutors: [
    tutor({
      id: 'tutor-anna',
      name: 'Anna Kowalska',
      offerings: [
        offering({ subjectId: 'matematyka', levelIds: ['liceum', 'matura'], hourlyRate: 120, lengths: [60, 90] }),
      ],
      availability: [availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' })],
    }),
  ],
  students: [
    student({ id: 'student-julia', name: 'Julia Zielińska' }),
    student({ id: 'student-kacper', name: 'Kacper Szymański' }),
  ],
}
const seed = seedWith(seedParts)

/** Monday 9 March, 17:00 Warsaw: a week ahead, inside Anna's Monday window. */
const MONDAY_9_MARCH_17 = '2026-03-09T16:00:00.000Z'

function seriesRequest(
  endDate: string | null,
  overrides: Partial<CreateLessonRequestInput> = {},
): CreateLessonRequestInput {
  return {
    tutorId: 'tutor-anna',
    offeringId: 'tutor-anna-offering-1',
    levelId: 'matura',
    length: 60,
    start: MONDAY_9_MARCH_17,
    series: { endDate },
    ...overrides,
  }
}

export function describeLessonSeriesContract(setUp: ContractSetUp) {
  describe('Lesson Series: requesting one', () => {
    it('a series request is pending with its weekly pattern, priced per lesson, expiring like its first lesson', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      const created = await dataSource.createLessonRequest(seriesRequest('2026-03-30', { length: 90 }))

      expect(created).toMatchObject({
        studentId: 'student-julia',
        tutorId: 'tutor-anna',
        start: MONDAY_9_MARCH_17,
        length: 90,
        // 120 zł/h × 90 min / 60, for each lesson
        price: 180,
        status: 'pending',
        series: { weekday: 1, time: '17:00', firstDate: '2026-03-09', endDate: '2026-03-30' },
        expiresAt: '2026-03-04T09:00:00.000Z',
      })
      expect(await dataSource.listLessonRequests()).toEqual([created])
    })

    it('the first lesson follows the same slot and notice rules as a one-time lesson', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // 17:10 is off the grid; 15:45 starts before the window; Thursday 5
      // March 09:45 Warsaw is 15 minutes short of 3 days' notice (and has no window).
      await expect(dataSource.createLessonRequest(seriesRequest(null, { start: '2026-03-09T16:10:00.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.createLessonRequest(seriesRequest(null, { start: '2026-03-09T14:45:00.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.createLessonRequest(seriesRequest(null, { start: '2026-03-05T08:45:00.000Z' }))).rejects.toMatchObject({ code: 'outside-booking-window' })
      expect(await dataSource.listLessonRequests()).toEqual([])
    })

    it('a series must start within 8 weeks, but may run on past them, with or without an end date', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // 8 weeks from now is Monday 27 April 11:00 Warsaw.
      await expect(dataSource.createLessonRequest(seriesRequest(null, { start: '2026-04-27T14:00:00.000Z' }))).rejects.toMatchObject({ code: 'outside-booking-window' })
      await expect(dataSource.createLessonRequest(seriesRequest('2026-09-28', { start: '2026-04-20T14:00:00.000Z' }))).resolves.toMatchObject({
        series: { firstDate: '2026-04-20', endDate: '2026-09-28' },
      })
      await expect(dataSource.createLessonRequest(seriesRequest(null))).resolves.toMatchObject({
        series: { firstDate: '2026-03-09', endDate: null },
      })
    })

    it('refuses an end date before the first lesson or one that isn’t a date', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      await expect(dataSource.createLessonRequest(seriesRequest('2026-03-08'))).rejects.toMatchObject({ code: 'invalid-series-end-date' })
      await expect(dataSource.createLessonRequest(seriesRequest('in a month'))).rejects.toMatchObject({ code: 'invalid-series-end-date' })
      await expect(dataSource.createLessonRequest(seriesRequest('2026-02-30'))).rejects.toMatchObject({ code: 'invalid-series-end-date' })
      // A series may end on its first date: one lesson.
      await expect(dataSource.createLessonRequest(seriesRequest('2026-03-09'))).resolves.toMatchObject({ status: 'pending' })
    })
  })

  describe('Lesson Series: the tutor approves with clashing dates skipped', () => {
    // Anna already teaches Kacper on Monday 23 March, 17:30–18:30 Warsaw.
    const withKacpersLesson = seedWith({
      ...seedParts,
      lessons: [lesson({ id: 'kacper-lesson', tutorId: 'tutor-anna', studentId: 'student-kacper', start: '2026-03-23T16:30:00.000Z' })],
    })

    it('the tutor sees which dates of a pending series clash with their lessons', async () => {
      const { dataSource } = setUp({ seed: withKacpersLesson })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.createLessonRequest(seriesRequest('2026-03-30'))
      await dataSource.logInAs('tutor-anna')

      const [received] = await dataSource.listLessonRequests()

      expect(received).toMatchObject({ id: sent.id, clashingStarts: ['2026-03-23T16:00:00.000Z'] })
    })

    it('approving creates a series Booking with a lesson each week through the end date, skipping the clash', async () => {
      const { dataSource } = setUp({ seed: withKacpersLesson })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.createLessonRequest(seriesRequest('2026-03-30'))
      await dataSource.logInAs('tutor-anna')

      const approval = await dataSource.approveLessonRequest(sent.id)

      expect(approval.request).toMatchObject({ id: sent.id, status: 'approved' })
      expect(approval.booking).toMatchObject({
        kind: 'series',
        tutorId: 'tutor-anna',
        studentId: 'student-julia',
        lessonRequestId: sent.id,
        series: {
          weekday: 1,
          time: '17:00',
          firstDate: '2026-03-09',
          endDate: '2026-03-30',
          skippedStarts: ['2026-03-23T16:00:00.000Z'],
        },
      })
      expect(approval.skippedStarts).toEqual(['2026-03-23T16:00:00.000Z'])
      // 17:00 Warsaw each Monday; summer time starts on 29 March.
      expect(approval.lessons.map((each) => [each.start, each.bookingId, each.price, each.status])).toEqual([
        ['2026-03-09T16:00:00.000Z', approval.booking.id, 120, 'scheduled'],
        ['2026-03-16T16:00:00.000Z', approval.booking.id, 120, 'scheduled'],
        ['2026-03-30T15:00:00.000Z', approval.booking.id, 120, 'scheduled'],
      ])

      await dataSource.logInAs('student-julia')
      expect(await dataSource.listLessons()).toEqual(approval.lessons)
    })
  })

  describe('Lesson Series: competing requests are declined automatically', () => {
    it('approving a series declines every pending request overlapping one of its lessons, notifying each student', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('student-kacper')
      const overlapping = await dataSource.createLessonRequest(seriesRequest(null, { series: undefined, start: '2026-03-23T16:30:00.000Z' }))
      const competingSeries = await dataSource.createLessonRequest(seriesRequest(null, { start: '2026-03-30T15:00:00.000Z' }))
      const rightAfter = await dataSource.createLessonRequest(seriesRequest(null, { series: undefined, start: '2026-03-23T17:00:00.000Z' }))
      await dataSource.logInAs('student-julia')
      const julias = await dataSource.createLessonRequest(seriesRequest('2026-04-06'))
      await dataSource.logInAs('tutor-anna')
      clock.advanceBy(60 * 60_000)

      await dataSource.approveLessonRequest(julias.id)

      const statuses = Object.fromEntries((await dataSource.listLessonRequests()).map((each) => [each.id, each.status]))
      expect(statuses).toEqual({
        [julias.id]: 'approved',
        [overlapping.id]: 'declined',
        [competingSeries.id]: 'declined',
        [rightAfter.id]: 'pending',
      })
      await dataSource.logInAs('student-kacper')
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.lessonRequestId, each.createdAt])).toEqual([
        ['lesson-request-auto-declined', overlapping.id, '2026-03-02T10:00:00.000Z'],
        ['lesson-request-auto-declined', competingSeries.id, '2026-03-02T10:00:00.000Z'],
      ])
    })

    it('approving a one-time lesson declines a series request it takes the first lesson of, but leaves one it only clashes with later', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-kacper')
      const startsThere = await dataSource.createLessonRequest(seriesRequest(null, { start: '2026-03-16T16:00:00.000Z' }))
      const startsEarlier = await dataSource.createLessonRequest(seriesRequest('2026-03-30'))
      await dataSource.logInAs('student-julia')
      const single = await dataSource.createLessonRequest(seriesRequest(null, { series: undefined, start: '2026-03-16T16:00:00.000Z' }))
      await dataSource.logInAs('tutor-anna')

      await dataSource.approveLessonRequest(single.id)

      const requests = await dataSource.listLessonRequests()
      expect(requests.find((each) => each.id === startsThere.id)?.status).toBe('declined')
      // The taken date is now just a clash that approving would skip.
      expect(requests.find((each) => each.id === startsEarlier.id)).toMatchObject({
        status: 'pending',
        clashingStarts: ['2026-03-16T16:00:00.000Z'],
      })
    })
  })

  describe('Lesson Series: until cancelled', () => {
    it('lessons are created up to the 8-week horizon, then on a rolling basis as time passes', async () => {
      const { dataSource, clock, reload } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.createLessonRequest(seriesRequest(null))
      await dataSource.logInAs('tutor-anna')

      const approval = await dataSource.approveLessonRequest(sent.id)

      expect(approval.booking).toMatchObject({ kind: 'series', series: { endDate: null, skippedStarts: [] } })
      // The horizon is Monday 27 April 11:00 Warsaw, so that day's 17:00 lesson isn't there yet.
      const starts = async () => (await dataSource.listLessons()).map((each) => each.start)
      expect(await starts()).toEqual([
        '2026-03-09T16:00:00.000Z',
        '2026-03-16T16:00:00.000Z',
        '2026-03-23T16:00:00.000Z',
        '2026-03-30T15:00:00.000Z',
        '2026-04-06T15:00:00.000Z',
        '2026-04-13T15:00:00.000Z',
        '2026-04-20T15:00:00.000Z',
      ])

      clock.advanceBy(7 * 24 * 60 * 60_000)
      expect((await starts()).slice(-2)).toEqual(['2026-04-20T15:00:00.000Z', '2026-04-27T15:00:00.000Z'])

      clock.advanceBy(14 * 24 * 60 * 60_000)
      expect(await starts()).toHaveLength(10)
      expect((await reload().listLessons()).at(-1)?.start).toBe('2026-05-11T15:00:00.000Z')
    })

    it('a rolling date that clashes with another lesson booked meanwhile is skipped', async () => {
      const { dataSource, clock } = setUp({
        seed: seedWith({
          ...seedParts,
          // Monday 27 April 17:00 Warsaw, already beyond the series' first horizon.
          lessons: [lesson({ id: 'kacper-lesson', tutorId: 'tutor-anna', studentId: 'student-kacper', start: '2026-04-27T15:00:00.000Z' })],
        }),
      })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.createLessonRequest(seriesRequest(null))
      await dataSource.logInAs('tutor-anna')
      await dataSource.approveLessonRequest(sent.id)

      clock.advanceBy(14 * 24 * 60 * 60_000)

      const series = await dataSource.listLessonSeries()
      expect(series).toHaveLength(1)
      expect(series[0]?.series.skippedStarts).toEqual(['2026-04-27T15:00:00.000Z'])
      expect(series[0]?.upcomingLessons.map((each) => each.start).slice(-2)).toEqual([
        '2026-04-20T15:00:00.000Z',
        '2026-05-04T15:00:00.000Z',
      ])
    })
  })
}
