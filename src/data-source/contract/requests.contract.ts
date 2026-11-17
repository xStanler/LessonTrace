import { describe, expect, it } from 'vitest'
import type { CreateLessonRequestInput } from '@/domain/requests'
import { availabilityWindow, lesson, offering, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

// The contract's default now, 2026-03-02T09:00Z, is Monday 10:00 in Warsaw
// (UTC+1 until 29 March, UTC+2 after). Anna teaches Mondays 16:00–20:00 and
// Thursdays 08:00–12:00, Warsaw time.

const seed = seedWith({
  tutors: [
    tutor({
      id: 'tutor-anna',
      name: 'Anna Kowalska',
      offerings: [
        offering({ subjectId: 'matematyka', levelIds: ['liceum', 'matura'], hourlyRate: 120, lengths: [45, 60, 90] }),
      ],
      availability: [
        availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' }),
        availabilityWindow({ weekday: 4, start: '08:00', end: '12:00' }),
      ],
    }),
    tutor({ id: 'tutor-other' }),
  ],
  students: [
    student({ id: 'student-julia', name: 'Julia Zielińska' }),
    student({ id: 'student-kacper', name: 'Kacper Szymański' }),
  ],
})

/** Monday 9 March, 17:00 Warsaw: a week ahead, inside Anna's Monday window. */
const NEXT_MONDAY_17 = '2026-03-09T16:00:00.000Z'

function request(overrides: Partial<CreateLessonRequestInput> = {}): CreateLessonRequestInput {
  return {
    tutorId: 'tutor-anna',
    offeringId: 'tutor-anna-offering-1',
    levelId: 'matura',
    length: 60,
    start: NEXT_MONDAY_17,
    ...overrides,
  }
}

export function describeRequestsContract(setUp: ContractSetUp) {
  describe('Lesson Requests: creating one', () => {
    it('a student’s new Lesson Request is pending, priced from the Offering, with an expiry stored', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      const created = await dataSource.createLessonRequest(
        request({ length: 90, message: 'Chcę powtórzyć całki.' }),
      )

      expect(created).toMatchObject({
        studentId: 'student-julia',
        studentName: 'Julia Zielińska',
        tutorId: 'tutor-anna',
        tutorName: 'Anna Kowalska',
        offeringId: 'tutor-anna-offering-1',
        subject: { id: 'matematyka', name: 'Matematyka' },
        level: { id: 'matura', name: 'Matura' },
        length: 90,
        start: NEXT_MONDAY_17,
        // 120 zł/h × 90 min / 60
        price: 180,
        message: 'Chcę powtórzyć całki.',
        status: 'pending',
        createdAt: '2026-03-02T09:00:00.000Z',
      })
      expect(await dataSource.listLessonRequests()).toEqual([created])
    })

    it('expires 48 hours after it was sent when the lesson is further off', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      const created = await dataSource.createLessonRequest(request({ start: NEXT_MONDAY_17 }))

      expect(created.expiresAt).toBe('2026-03-04T09:00:00.000Z')
    })

    it('expires 2 days before the lesson when that comes sooner than 48 hours', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // Thursday 5 March, 11:00 Warsaw: 3 days and 1 hour ahead.
      const created = await dataSource.createLessonRequest(
        request({ start: '2026-03-05T10:00:00.000Z' }),
      )

      expect(created.expiresAt).toBe('2026-03-03T10:00:00.000Z')
    })

    it('leaves the message empty when the student writes none or only spaces', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      const without = await dataSource.createLessonRequest(request())
      const blank = await dataSource.createLessonRequest(request({ message: '   ' }))

      expect([without.message, blank.message]).toEqual([null, null])
    })

    it('notifies the tutor, who sees the request among theirs, and no one else', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const created = await dataSource.createLessonRequest(request())

      await dataSource.logInAs('tutor-anna')
      expect(await dataSource.listNotifications()).toEqual([
        {
          id: expect.any(String) as string,
          recipientId: 'tutor-anna',
          type: 'lesson-request-received',
          lessonRequestId: created.id,
          createdAt: '2026-03-02T09:00:00.000Z',
          read: false,
        },
      ])
      // The tutor sees the same request, with the tutor's own answers.
      expect(await dataSource.listLessonRequests()).toEqual([
        { ...created, actions: expect.objectContaining({ approve: true, withdraw: false }) as unknown },
      ])

      await dataSource.logInAs('student-kacper')
      expect(await dataSource.listLessonRequests()).toEqual([])
      expect(await dataSource.listNotifications()).toEqual([])
      await dataSource.logInAs('tutor-other')
      expect(await dataSource.listLessonRequests()).toEqual([])
    })

    it('lists the newest request first and keeps requests after a reload', async () => {
      const { dataSource, clock, reload } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const first = await dataSource.createLessonRequest(request())
      clock.advanceBy(60_000)
      const second = await dataSource.createLessonRequest(
        request({ start: '2026-03-09T17:00:00.000Z' }),
      )

      expect((await reload().listLessonRequests()).map((each) => each.id)).toEqual([
        second.id,
        first.id,
      ])
    })

    it('only lets a logged-in student send a Lesson Request', async () => {
      const { dataSource } = setUp({ seed })

      await expect(dataSource.createLessonRequest(request())).rejects.toMatchObject({ code: 'not-logged-in' })
      await expect(dataSource.listLessonRequests()).rejects.toMatchObject({ code: 'not-logged-in' })

      await dataSource.logInAs('tutor-other')
      await expect(dataSource.createLessonRequest(request())).rejects.toMatchObject({ code: 'not-allowed-for-role' })
    })

    it('refuses an unknown tutor, an Offering the tutor doesn’t have, or a Level or length the Offering doesn’t allow', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      await expect(dataSource.createLessonRequest(request({ tutorId: 'nobody' }))).rejects.toMatchObject({ code: 'not-found' })
      await expect(
        dataSource.createLessonRequest(request({ offeringId: 'tutor-other-offering-1' })),
      ).rejects.toMatchObject({ code: 'invalid-lesson-request' })
      await expect(dataSource.createLessonRequest(request({ levelId: 'studia' }))).rejects.toMatchObject({ code: 'invalid-lesson-request' })
      await expect(dataSource.createLessonRequest(request({ length: 120 }))).rejects.toMatchObject({ code: 'invalid-lesson-request' })
      expect(await dataSource.listLessonRequests()).toEqual([])
    })
  })

  describe('Lesson Requests: slot validity', () => {
    it('accepts any start on the 15-minute grid and refuses one off it', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // 17:15 and 17:45 Warsaw are on the grid; 17:10 and 17:15:30 are not.
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T16:15:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T16:45:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T16:10:00.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T16:15:30.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
    })

    it('needs the whole lesson inside one Availability window', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // Monday window 16:00–20:00 Warsaw: 16:00 and 19:00 + 60 min fit,
      // 15:45 starts too early, 19:15 + 60 min and 18:45 + 90 min end too late.
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T15:00:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T18:00:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T14:45:00.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T18:15:00.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T17:45:00.000Z', length: 90 }))).rejects.toMatchObject({ code: 'slot-unavailable' })
      // Tuesday has no window at all.
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-10T16:00:00.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
    })

    it('reads Availability in Warsaw time after the switch to summer time', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // Monday 13 April: Warsaw is UTC+2, so the window is 14:00–18:00 UTC.
      await expect(dataSource.createLessonRequest(request({ start: '2026-04-13T14:00:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-04-13T17:15:00.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
    })

    it('refuses a start that would overlap one of the tutor’s scheduled lessons', async () => {
      const { dataSource } = setUp({
        seed: {
          ...seed,
          // Monday 9 March 17:00–18:00 Warsaw, with another student.
          lessons: [lesson({ id: 'taken', tutorId: 'tutor-anna', studentId: 'student-kacper', start: NEXT_MONDAY_17 })],
        },
      })
      await dataSource.logInAs('student-julia')

      await expect(dataSource.createLessonRequest(request({ start: NEXT_MONDAY_17 }))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T15:30:00.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T16:45:00.000Z' }))).rejects.toMatchObject({ code: 'slot-unavailable' })
      // Right before and right after the lesson are free.
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T15:00:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-09T17:00:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
    })

    it('ignores cancelled lessons and other tutors’ lessons', async () => {
      const { dataSource } = setUp({
        seed: {
          ...seed,
          lessons: [
            lesson({ id: 'cancelled', tutorId: 'tutor-anna', start: NEXT_MONDAY_17, status: 'cancelled', cancelledBy: 'student' }),
            lesson({ id: 'elsewhere', tutorId: 'tutor-other', start: NEXT_MONDAY_17 }),
          ],
        },
      })
      await dataSource.logInAs('student-julia')

      await expect(dataSource.createLessonRequest(request({ start: NEXT_MONDAY_17 }))).resolves.toMatchObject({ status: 'pending' })
    })

    it('lets pending requests from other students share a slot', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-kacper')
      await dataSource.createLessonRequest(request({ start: NEXT_MONDAY_17 }))

      await dataSource.logInAs('student-julia')

      await expect(dataSource.createLessonRequest(request({ start: NEXT_MONDAY_17 }))).resolves.toMatchObject({ status: 'pending' })
    })
  })

  describe('Lesson Requests: notice and horizon', () => {
    it('refuses a lesson less than 3 days ahead and accepts one exactly 3 days ahead', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // Thursday 5 March: 09:45 Warsaw is 15 minutes short of 3 days; 10:00 is exactly 3 days.
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-05T08:45:00.000Z' }))).rejects.toMatchObject({ code: 'outside-booking-window' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-03-05T09:00:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
    })

    it('refuses a one-time lesson more than 8 weeks ahead', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // 8 weeks from now is Monday 27 April 11:00 Warsaw.
      await expect(dataSource.createLessonRequest(request({ start: '2026-04-20T14:00:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-04-27T14:00:00.000Z' }))).rejects.toMatchObject({ code: 'outside-booking-window' })
    })

    it('measures notice and horizon from the clock’s current time', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      clock.set('2026-03-07T09:00:00.000Z')
      await expect(dataSource.createLessonRequest(request({ start: NEXT_MONDAY_17 }))).rejects.toMatchObject({ code: 'outside-booking-window' })
      await expect(dataSource.createLessonRequest(request({ start: '2026-04-27T14:00:00.000Z' }))).resolves.toMatchObject({ status: 'pending' })
    })
  })

  describe('Lesson Requests: requestable start times', () => {
    it('offers this week only the starts at least 3 days ahead that fit a window, every 15 minutes', async () => {
      const { dataSource } = setUp({ seed })

      const week = await dataSource.getRequestableStarts({ tutorId: 'tutor-anna', length: 60 })

      expect(week.weekStart).toBe('2026-03-02')
      expect(week.previousWeekStart).toBeNull()
      expect(week.nextWeekStart).toBe('2026-03-09')
      expect(week.days.map((day) => [day.date, day.weekday])).toEqual([
        ['2026-03-02', 1],
        ['2026-03-03', 2],
        ['2026-03-04', 3],
        ['2026-03-05', 4],
        ['2026-03-06', 5],
        ['2026-03-07', 6],
        ['2026-03-08', 7],
      ])
      // Monday is too soon; Thursday's 08:00–12:00 window opens to requests at 10:00 Warsaw.
      expect(week.days.map((day) => day.starts)).toEqual([
        [],
        [],
        [],
        [
          '2026-03-05T09:00:00.000Z',
          '2026-03-05T09:15:00.000Z',
          '2026-03-05T09:30:00.000Z',
          '2026-03-05T09:45:00.000Z',
          '2026-03-05T10:00:00.000Z',
        ],
        [],
        [],
        [],
      ])
    })

    it('leaves out starts that would overlap a scheduled lesson, but not ones with pending requests', async () => {
      const { dataSource } = setUp({
        seed: {
          ...seed,
          lessons: [lesson({ id: 'taken', tutorId: 'tutor-anna', studentId: 'student-kacper', start: NEXT_MONDAY_17 })],
        },
      })
      await dataSource.logInAs('student-julia')
      await dataSource.createLessonRequest(request({ start: '2026-03-09T18:00:00.000Z' }))

      const week = await dataSource.getRequestableStarts({ tutorId: 'tutor-anna', length: 60, weekStart: '2026-03-09' })

      // Monday 16:00–20:00 Warsaw with a lesson at 17:00–18:00.
      expect(week.days[0]?.starts).toEqual([
        '2026-03-09T15:00:00.000Z',
        '2026-03-09T17:00:00.000Z',
        '2026-03-09T17:15:00.000Z',
        '2026-03-09T17:30:00.000Z',
        '2026-03-09T17:45:00.000Z',
        '2026-03-09T18:00:00.000Z',
      ])
    })

    it('fits the chosen length inside the window', async () => {
      const { dataSource } = setUp({ seed })

      const week = await dataSource.getRequestableStarts({ tutorId: 'tutor-anna', length: 90, weekStart: '2026-03-09' })

      expect(week.days[3]?.starts).toEqual([
        '2026-03-12T07:00:00.000Z',
        '2026-03-12T07:15:00.000Z',
        '2026-03-12T07:30:00.000Z',
        '2026-03-12T07:45:00.000Z',
        '2026-03-12T08:00:00.000Z',
        '2026-03-12T08:15:00.000Z',
        '2026-03-12T08:30:00.000Z',
        '2026-03-12T08:45:00.000Z',
        '2026-03-12T09:00:00.000Z',
        '2026-03-12T09:15:00.000Z',
        // 10:30 Warsaw + 90 min ends at 12:00, the window's end.
        '2026-03-12T09:30:00.000Z',
      ])
    })

    it('stops at the 8-week horizon and refuses weeks outside it', async () => {
      const { dataSource } = setUp({ seed })

      const lastWeek = await dataSource.getRequestableStarts({ tutorId: 'tutor-anna', length: 60, weekStart: '2026-04-27' })

      expect(lastWeek.nextWeekStart).toBeNull()
      expect(lastWeek.previousWeekStart).toBe('2026-04-20')
      // Monday 27 April 16:00 Warsaw is past the horizon (11:00 that day).
      expect(lastWeek.days.flatMap((day) => day.starts)).toEqual([])
      await expect(dataSource.getRequestableStarts({ tutorId: 'tutor-anna', length: 60, weekStart: '2026-05-04' })).rejects.toMatchObject({ code: 'outside-booking-window' })
      await expect(dataSource.getRequestableStarts({ tutorId: 'tutor-anna', length: 60, weekStart: '2026-02-23' })).rejects.toMatchObject({ code: 'outside-booking-window' })
      await expect(dataSource.getRequestableStarts({ tutorId: 'nobody', length: 60 })).rejects.toMatchObject({ code: 'not-found' })
    })

    it('offers only starts that a Lesson Request is accepted for', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      const week = await dataSource.getRequestableStarts({ tutorId: 'tutor-anna', length: 45, weekStart: '2026-03-09' })
      const starts = week.days.flatMap((day) => day.starts)

      expect(starts.length).toBeGreaterThan(0)
      for (const start of starts) {
        await expect(dataSource.createLessonRequest(request({ start, length: 45 }))).resolves.toMatchObject({ status: 'pending' })
      }
    })
  })
}
