import { describe, expect, it } from 'vitest'
import type { CreateLessonRequestInput } from '@/domain/requests'
import { availabilityWindow, lesson, offering, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

// The contract's default now, 2026-03-02T09:00Z, is Monday 10:00 in Warsaw
// (UTC+1). Anna teaches Mondays 16:00–20:00 Warsaw time.

const seed = seedWith({
  tutors: [
    tutor({
      id: 'tutor-anna',
      name: 'Anna Kowalska',
      offerings: [
        offering({ subjectId: 'matematyka', levelIds: ['liceum', 'matura'], hourlyRate: 120, lengths: [60, 90] }),
      ],
      availability: [availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' })],
    }),
    tutor({ id: 'tutor-other', name: 'Piotr Nowak' }),
  ],
  students: [
    student({ id: 'student-julia', name: 'Julia Zielińska' }),
    student({ id: 'student-kacper', name: 'Kacper Szymański' }),
  ],
})

const HOUR = 60 * 60_000

/** Monday 9 March, 17:00 Warsaw: a week ahead, inside Anna's Monday window. */
const MONDAY_9_MARCH_17 = '2026-03-09T16:00:00.000Z'
/** Tuesday 10 March, 18:00 Warsaw: outside Anna's Availability. */
const TUESDAY_10_MARCH_18 = '2026-03-10T17:00:00.000Z'

function request(overrides: Partial<CreateLessonRequestInput> = {}): CreateLessonRequestInput {
  return {
    tutorId: 'tutor-anna',
    offeringId: 'tutor-anna-offering-1',
    levelId: 'matura',
    length: 90,
    start: MONDAY_9_MARCH_17,
    ...overrides,
  }
}

type DataSourceUnderTest = ReturnType<ContractSetUp>['dataSource']

/** `studentId` sends a Lesson Request, then Anna is logged in to answer it. */
async function pendingRequest(
  dataSource: DataSourceUnderTest,
  overrides: Partial<CreateLessonRequestInput> = {},
  studentId = 'student-julia',
) {
  await dataSource.logInAs(studentId)
  const sent = await dataSource.createLessonRequest(request(overrides))
  await dataSource.logInAs('tutor-anna')
  return sent
}

/** The type, request and time of each of `userId`'s notifications, newest first. */
async function notificationsOf(dataSource: DataSourceUnderTest, userId: string) {
  await dataSource.logInAs(userId)
  return (await dataSource.listNotifications()).map((each) => [
    each.type,
    each.lessonRequestId,
    each.createdAt,
  ])
}

async function statusesOf(dataSource: DataSourceUnderTest) {
  return Object.fromEntries(
    (await dataSource.listLessonRequests()).map((each) => [each.id, each.status]),
  )
}

export function describeRequestLifecycleContract(setUp: ContractSetUp) {
  describe('Lesson Requests: the tutor sends a Counter-proposal', () => {
    it('a Counter-proposal sets the request `countered` with the proposed slot and the tutor’s message attached', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      clock.advanceBy(HOUR)

      const countered = await dataSource.sendCounterProposal(sent.id, {
        start: TUESDAY_10_MARCH_18,
        message: '  Może we wtorek?  ',
      })

      expect(countered).toMatchObject({
        id: sent.id,
        status: 'countered',
        start: MONDAY_9_MARCH_17,
        counterProposal: { start: TUESDAY_10_MARCH_18, sentAt: '2026-03-02T10:00:00.000Z' },
        messages: [{ from: 'tutor', text: 'Może we wtorek?', sentAt: '2026-03-02T10:00:00.000Z' }],
      })
      await dataSource.logInAs('student-julia')
      expect(await dataSource.listLessonRequests()).toEqual([
        { ...countered, actions: expect.objectContaining({ acceptCounterProposal: true, counterPropose: false }) as unknown },
      ])
    })

    it('a Counter-proposal resets the expiry so the student has 48 h', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      clock.advanceBy(HOUR)

      const countered = await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })

      expect(sent.expiresAt).toBe('2026-03-04T09:00:00.000Z')
      expect(countered.expiresAt).toBe('2026-03-04T10:00:00.000Z')
    })

    it('the reset expiry is capped at 2 days before the proposed lesson', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      clock.advanceBy(HOUR)

      // Thursday 5 March, 16:00 Warsaw: just over 3 days ahead.
      const countered = await dataSource.sendCounterProposal(sent.id, { start: '2026-03-05T15:00:00.000Z' })

      expect(countered.expiresAt).toBe('2026-03-03T15:00:00.000Z')
    })

    it('notifies the student of the Counter-proposal', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      clock.advanceBy(HOUR)

      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })

      expect(await notificationsOf(dataSource, 'student-julia')).toEqual([
        ['counter-proposal-received', sent.id, '2026-03-02T10:00:00.000Z'],
      ])
    })

    it('the proposed slot may fall outside Availability, but must be on the grid, clear of the tutor’s lessons and inside the booking window', async () => {
      const { dataSource } = setUp({
        seed: {
          ...seed,
          // Wednesday 11 March, 17:00–18:00 Warsaw, with Kacper.
          lessons: [lesson({ id: 'taken', tutorId: 'tutor-anna', studentId: 'student-kacper', start: '2026-03-11T16:00:00.000Z' })],
        },
      })
      const sent = await pendingRequest(dataSource)

      for (const [start, code] of [
        // 16:30–18:00 overlaps the lesson.
        ['2026-03-11T15:30:00.000Z', 'slot-unavailable'],
        // 17:10 is off the 15-minute grid.
        ['2026-03-10T16:10:00.000Z', 'slot-unavailable'],
        // Thursday 5 March, 9:00: under 3 days ahead.
        ['2026-03-05T08:00:00.000Z', 'outside-booking-window'],
        // Tuesday 28 April: more than 8 weeks ahead.
        ['2026-04-28T15:00:00.000Z', 'outside-booking-window'],
      ] as const) {
        await expect(dataSource.sendCounterProposal(sent.id, { start })).rejects.toMatchObject({ code })
      }
      expect(await statusesOf(dataSource)).toEqual({ [sent.id]: 'pending' })

      // 18:00–19:30, right after the lesson.
      await expect(dataSource.sendCounterProposal(sent.id, { start: '2026-03-11T17:00:00.000Z' })).resolves.toMatchObject({ status: 'countered' })
    })

    it('only the request’s tutor can send a Counter-proposal, and only while the request is pending', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      const proposal = { start: TUESDAY_10_MARCH_18 }

      await dataSource.logInAs('student-julia')
      await expect(dataSource.sendCounterProposal(sent.id, proposal)).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await dataSource.logInAs('tutor-other')
      await expect(dataSource.sendCounterProposal(sent.id, proposal)).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('tutor-anna')
      await dataSource.sendCounterProposal(sent.id, proposal)
      await expect(dataSource.sendCounterProposal(sent.id, proposal)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
      await expect(dataSource.approveLessonRequest(sent.id)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
      await expect(dataSource.declineLessonRequest(sent.id)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
    })
  })

  describe('Lesson Requests: the student answers a Counter-proposal', () => {
    it('accepting it approves the request at the proposed slot and books the lesson there', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')
      clock.advanceBy(HOUR)

      const approval = await dataSource.acceptCounterProposal(sent.id)

      expect(approval.request).toMatchObject({ id: sent.id, status: 'approved', start: TUESDAY_10_MARCH_18 })
      expect(approval.booking).toMatchObject({ kind: 'single', lessonRequestId: sent.id, createdAt: '2026-03-02T10:00:00.000Z' })
      expect(approval.lessons.map((each) => [each.start, each.length, each.price, each.status])).toEqual([
        [TUESDAY_10_MARCH_18, 90, 180, 'scheduled'],
      ])
      expect(await dataSource.listLessons()).toEqual(approval.lessons)
      await dataSource.logInAs('tutor-anna')
      expect(await dataSource.listLessons()).toEqual(approval.lessons)
    })

    it('accepting it notifies the tutor', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')
      clock.advanceBy(HOUR)

      await dataSource.acceptCounterProposal(sent.id)

      expect((await notificationsOf(dataSource, 'tutor-anna'))[0]).toEqual(
        ['counter-proposal-accepted', sent.id, '2026-03-02T10:00:00.000Z'],
      )
    })

    it('accepting a Counter-proposal for a series books the series from the proposed start', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource, { length: 60, series: { endDate: '2026-03-24' } })
      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')

      const approval = await dataSource.acceptCounterProposal(sent.id)

      expect(approval.request.series).toEqual({ weekday: 2, time: '18:00', firstDate: '2026-03-10', endDate: '2026-03-24' })
      expect(approval.lessons.map((each) => each.start)).toEqual([
        TUESDAY_10_MARCH_18,
        '2026-03-17T17:00:00.000Z',
        '2026-03-24T17:00:00.000Z',
      ])
    })

    it('a Counter-proposal for a series can’t start after the series’ end date', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource, { length: 60, series: { endDate: MONDAY_9_MARCH_17.slice(0, 10) } })

      await expect(dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })).rejects.toMatchObject({ code: 'invalid-series-end-date' })
    })

    it('declining it sets the request `counter-declined` and notifies the tutor', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')
      clock.advanceBy(HOUR)

      const declined = await dataSource.declineCounterProposal(sent.id)

      expect(declined).toMatchObject({ id: sent.id, status: 'counter-declined', start: MONDAY_9_MARCH_17 })
      expect(await dataSource.listLessons()).toEqual([])
      expect((await notificationsOf(dataSource, 'tutor-anna'))[0]).toEqual(
        ['counter-proposal-declined', sent.id, '2026-03-02T10:00:00.000Z'],
      )
    })

    it('after the student declines it, the tutor approves the original time', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')
      await dataSource.declineCounterProposal(sent.id)
      clock.advanceBy(HOUR)
      await dataSource.logInAs('tutor-anna')

      const approval = await dataSource.approveLessonRequest(sent.id)

      expect(approval.request).toMatchObject({ status: 'approved', start: MONDAY_9_MARCH_17 })
      expect(approval.lessons.map((each) => each.start)).toEqual([MONDAY_9_MARCH_17])
      expect((await notificationsOf(dataSource, 'student-julia'))[0]?.[0]).toBe('lesson-request-approved')
    })

    it('after the student declines it, the tutor declines the original time', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')
      await dataSource.declineCounterProposal(sent.id)
      clock.advanceBy(HOUR)
      await dataSource.logInAs('tutor-anna')

      const declined = await dataSource.declineLessonRequest(sent.id)

      expect(declined.status).toBe('declined')
      expect(await dataSource.listLessons()).toEqual([])
      expect((await notificationsOf(dataSource, 'student-julia'))[0]?.[0]).toBe('lesson-request-declined')
    })

    it('after the student declines it, the tutor can’t send another Counter-proposal', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')
      await dataSource.declineCounterProposal(sent.id)
      await dataSource.logInAs('tutor-anna')

      await expect(dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
    })

    it('only the requesting student can answer a Counter-proposal, and only while it is open', async () => {
      const { dataSource } = setUp({ seed })
      const pending = await pendingRequest(dataSource)
      const sent = await pendingRequest(dataSource, { start: '2026-03-16T16:00:00.000Z' })
      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })

      await expect(dataSource.acceptCounterProposal(sent.id)).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await expect(dataSource.declineCounterProposal(sent.id)).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await dataSource.logInAs('student-kacper')
      await expect(dataSource.acceptCounterProposal(sent.id)).rejects.toMatchObject({ code: 'not-found' })
      await expect(dataSource.declineCounterProposal(sent.id)).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('student-julia')
      await expect(dataSource.acceptCounterProposal(pending.id)).rejects.toMatchObject({ code: 'lesson-request-not-countered' })
      await dataSource.declineCounterProposal(sent.id)
      await expect(dataSource.acceptCounterProposal(sent.id)).rejects.toMatchObject({ code: 'lesson-request-not-countered' })
      await expect(dataSource.declineCounterProposal(sent.id)).rejects.toMatchObject({ code: 'lesson-request-not-countered' })
      expect(await dataSource.listLessons()).toEqual([])
    })
  })

  describe('Lesson Requests: competing requests are declined automatically', () => {
    it('approving a request declines every other pending request overlapping the taken time, notifying each student', async () => {
      const { dataSource, clock } = setUp({ seed })
      // Julia's 17:00–18:30 against Kacper's 18:00–19:00 and Julia's own 16:00–17:00.
      const approved = await pendingRequest(dataSource)
      const overlapping = await pendingRequest(dataSource, { length: 60, start: '2026-03-09T17:00:00.000Z' }, 'student-kacper')
      const rightBefore = await pendingRequest(dataSource, { length: 60, start: '2026-03-09T15:00:00.000Z' })
      clock.advanceBy(HOUR)

      await dataSource.approveLessonRequest(approved.id)

      expect(await statusesOf(dataSource)).toEqual({
        [approved.id]: 'approved',
        [overlapping.id]: 'declined',
        [rightBefore.id]: 'pending',
      })
      expect(await notificationsOf(dataSource, 'student-kacper')).toEqual([
        ['lesson-request-auto-declined', overlapping.id, '2026-03-02T10:00:00.000Z'],
      ])
    })

    it('accepting a Counter-proposal declines the pending requests overlapping the proposed time', async () => {
      const { dataSource } = setUp({ seed })
      const countered = await pendingRequest(dataSource)
      // Monday 16 March: Anna proposes 17:00–18:30, Kacper asked for 17:30–18:30.
      const atProposedTime = await pendingRequest(dataSource, { length: 60, start: '2026-03-16T16:30:00.000Z' }, 'student-kacper')
      const atOriginalTime = await pendingRequest(dataSource, { start: MONDAY_9_MARCH_17 }, 'student-kacper')
      await dataSource.sendCounterProposal(countered.id, { start: '2026-03-16T16:00:00.000Z' })
      await dataSource.logInAs('student-julia')

      await dataSource.acceptCounterProposal(countered.id)

      await dataSource.logInAs('tutor-anna')
      expect(await statusesOf(dataSource)).toEqual({
        [countered.id]: 'approved',
        [atProposedTime.id]: 'declined',
        [atOriginalTime.id]: 'pending',
      })
      expect((await notificationsOf(dataSource, 'student-kacper'))[0]).toEqual(
        ['lesson-request-auto-declined', atProposedTime.id, '2026-03-02T09:00:00.000Z'],
      )
    })

    it('a counter-declined request on the taken time, and a Counter-proposal for it, are declined too', async () => {
      const { dataSource } = setUp({ seed })
      const approved = await pendingRequest(dataSource, { length: 60 })
      const counterDeclined = await pendingRequest(dataSource, { length: 60 }, 'student-kacper')
      const proposedThere = await pendingRequest(dataSource, { length: 60, start: '2026-03-16T16:00:00.000Z' }, 'student-kacper')
      const proposedElsewhere = await pendingRequest(dataSource, { length: 60, start: MONDAY_9_MARCH_17 }, 'student-kacper')
      await dataSource.sendCounterProposal(counterDeclined.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.sendCounterProposal(proposedThere.id, { start: MONDAY_9_MARCH_17 })
      await dataSource.sendCounterProposal(proposedElsewhere.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-kacper')
      await dataSource.declineCounterProposal(counterDeclined.id)
      await dataSource.logInAs('tutor-anna')

      await dataSource.approveLessonRequest(approved.id)

      expect(await statusesOf(dataSource)).toEqual({
        [approved.id]: 'approved',
        [counterDeclined.id]: 'declined',
        [proposedThere.id]: 'declined',
        [proposedElsewhere.id]: 'countered',
      })
    })
  })

  describe('Lesson Requests: expiry', () => {
    it('an unanswered request becomes `expired` at its expiry, notifying both sides', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      expect(sent.expiresAt).toBe('2026-03-04T09:00:00.000Z')

      clock.set('2026-03-04T08:59:00.000Z')
      expect(await statusesOf(dataSource)).toEqual({ [sent.id]: 'pending' })

      clock.set('2026-03-04T09:00:00.000Z')
      expect(await statusesOf(dataSource)).toEqual({ [sent.id]: 'expired' })
      await expect(dataSource.approveLessonRequest(sent.id)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
      await expect(dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })).rejects.toMatchObject({ code: 'lesson-request-not-pending' })

      expect((await notificationsOf(dataSource, 'tutor-anna'))[0]).toEqual(
        ['lesson-request-expired', sent.id, '2026-03-04T09:00:00.000Z'],
      )
      expect(await notificationsOf(dataSource, 'student-julia')).toEqual([
        ['lesson-request-expired', sent.id, '2026-03-04T09:00:00.000Z'],
      ])
    })

    it('a request for a lesson soon expires 2 days before it', async () => {
      // Thursday 5 March, 11:00 Warsaw: just over 3 days ahead, so expiring Tuesday 11:00.
      const { dataSource, clock } = setUp({
        seed: {
          ...seed,
          tutorProfiles: seed.tutorProfiles.map((each) => ({
            ...each,
            availability: [...each.availability, { id: 'thursday', weekday: 4, start: '09:00', end: '12:00' }],
          })),
        },
      })
      const sent = await pendingRequest(dataSource, { length: 60, start: '2026-03-05T10:00:00.000Z' })
      expect(sent.expiresAt).toBe('2026-03-03T10:00:00.000Z')
      clock.set('2026-03-03T10:00:00.000Z')

      expect(await statusesOf(dataSource)).toEqual({ [sent.id]: 'expired' })
    })

    it('a Counter-proposal the student leaves unanswered expires', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      clock.advanceBy(HOUR)
      const countered = await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')

      clock.set(countered.expiresAt)

      expect(await statusesOf(dataSource)).toEqual({ [sent.id]: 'expired' })
      await expect(dataSource.acceptCounterProposal(sent.id)).rejects.toMatchObject({ code: 'lesson-request-not-countered' })
      expect(await dataSource.listLessons()).toEqual([])
    })

    it('after the student declines a Counter-proposal, the tutor has 48 h to answer before the request expires', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      await dataSource.sendCounterProposal(sent.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')
      clock.advanceBy(HOUR)

      const declined = await dataSource.declineCounterProposal(sent.id)

      expect(declined.expiresAt).toBe('2026-03-04T10:00:00.000Z')
      clock.set('2026-03-04T10:00:00.000Z')
      expect(await statusesOf(dataSource)).toEqual({ [sent.id]: 'expired' })
    })

    it('a request with an outcome never expires', async () => {
      const { dataSource, clock } = setUp({ seed })
      const approved = await pendingRequest(dataSource)
      const declined = await pendingRequest(dataSource, { start: '2026-03-16T16:00:00.000Z' })
      await dataSource.approveLessonRequest(approved.id)
      await dataSource.declineLessonRequest(declined.id)

      clock.advanceBy(7 * 24 * HOUR)

      expect(await statusesOf(dataSource)).toEqual({ [approved.id]: 'approved', [declined.id]: 'declined' })
    })
  })

  describe('Lesson Requests: the student withdraws', () => {
    it('withdrawing a pending request sets it `withdrawn` and notifies the tutor', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      await dataSource.logInAs('student-julia')
      clock.advanceBy(HOUR)

      const withdrawn = await dataSource.withdrawLessonRequest(sent.id)

      expect(withdrawn).toMatchObject({ id: sent.id, status: 'withdrawn' })
      expect(await dataSource.listLessonRequests()).toEqual([withdrawn])
      expect((await notificationsOf(dataSource, 'tutor-anna'))[0]).toEqual(
        ['lesson-request-withdrawn', sent.id, '2026-03-02T10:00:00.000Z'],
      )
      await expect(dataSource.approveLessonRequest(sent.id)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
    })

    it('only the requesting student can withdraw it', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource)

      await expect(dataSource.withdrawLessonRequest(sent.id)).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await dataSource.logOut()
      await expect(dataSource.withdrawLessonRequest(sent.id)).rejects.toMatchObject({ code: 'not-logged-in' })
      await dataSource.logInAs('student-kacper')
      await expect(dataSource.withdrawLessonRequest(sent.id)).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('student-julia')
      expect(await statusesOf(dataSource)).toEqual({ [sent.id]: 'pending' })
    })

    it('only a pending request can be withdrawn', async () => {
      const { dataSource } = setUp({ seed })
      const approved = await pendingRequest(dataSource)
      const countered = await pendingRequest(dataSource, { start: '2026-03-16T16:00:00.000Z' })
      await dataSource.approveLessonRequest(approved.id)
      await dataSource.sendCounterProposal(countered.id, { start: TUESDAY_10_MARCH_18 })
      await dataSource.logInAs('student-julia')

      await expect(dataSource.withdrawLessonRequest(approved.id)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
      await expect(dataSource.withdrawLessonRequest(countered.id)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
    })
  })
}
