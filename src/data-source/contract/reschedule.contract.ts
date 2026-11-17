import { describe, expect, it } from 'vitest'
import type { RescheduleProposalInput } from '@/domain/reschedule'
import { availabilityWindow, lesson, offering, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

// The contract's default now, 2026-03-02T09:00Z, is Monday 10:00 in Warsaw
// (UTC+1 until 29 March). Anna teaches Mondays and Tuesdays 16:00–20:00,
// Warsaw time. Julia has a lesson with her on Monday 9 March, 17:00–18:00.

const seedParts = {
  tutors: [
    tutor({
      id: 'tutor-anna',
      name: 'Anna Kowalska',
      offerings: [offering({ subjectId: 'matematyka', levelIds: ['matura'], hourlyRate: 120, lengths: [60] })],
      availability: [
        availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' }),
        availabilityWindow({ weekday: 2, start: '16:00', end: '20:00' }),
      ],
    }),
    tutor({ id: 'tutor-bartek', name: 'Bartek Nowak' }),
  ],
  students: [
    student({ id: 'student-julia', name: 'Julia Zielińska' }),
    student({ id: 'student-kacper', name: 'Kacper Szymański' }),
  ],
}

/** Monday 9 March, 17:00 Warsaw. */
const MONDAY_9_MARCH_17 = '2026-03-09T16:00:00.000Z'
/** Monday 9 March, 18:00 Warsaw. */
const MONDAY_9_MARCH_18 = '2026-03-09T17:00:00.000Z'

const julias = lesson({
  id: 'julia-lesson',
  tutorId: 'tutor-anna',
  studentId: 'student-julia',
  levelId: 'matura',
  price: 120,
  start: MONDAY_9_MARCH_17,
})
const seed = seedWith({ ...seedParts, lessons: [julias] })

function moveJulias(start: string, message?: string): RescheduleProposalInput {
  return {
    target: { kind: 'lesson', lessonId: 'julia-lesson' },
    start,
    ...(message === undefined ? {} : { message }),
  }
}

export function describeRescheduleContract(setUp: ContractSetUp) {
  describe('Reschedule Proposals: proposing a new time', () => {
    it('the student proposes a new time with a message; it is pending for both sides and the tutor is notified', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      const proposal = await dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_18, 'Wcześniej mam trening.'))

      expect(proposal).toMatchObject({
        target: { kind: 'lesson', lessonId: 'julia-lesson' },
        tutorId: 'tutor-anna',
        studentId: 'student-julia',
        tutorName: 'Anna Kowalska',
        studentName: 'Julia Zielińska',
        subject: { id: 'matematyka' },
        level: { id: 'matura' },
        length: 60,
        proposedBy: 'student',
        originalStart: MONDAY_9_MARCH_17,
        start: MONDAY_9_MARCH_18,
        status: 'pending',
        messages: [{ from: 'student', text: 'Wcześniej mam trening.', sentAt: '2026-03-02T09:00:00.000Z' }],
        createdAt: '2026-03-02T09:00:00.000Z',
      })
      expect(await dataSource.listRescheduleProposals()).toEqual([proposal])

      await dataSource.logInAs('tutor-anna')
      expect(await dataSource.listRescheduleProposals()).toEqual([{ ...proposal, canAnswer: true }])
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.rescheduleProposalId])).toEqual([
        ['reschedule-proposed', proposal.id],
      ])
      // Nothing moves until the other side accepts.
      expect((await dataSource.listLessons()).map((each) => each.start)).toEqual([MONDAY_9_MARCH_17])
    })

    it('minimum notice doesn’t apply, but the new time must be in the future and within 8 weeks', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // Earlier today, and Monday 27 April 17:00 Warsaw, past the 8-week horizon.
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-02T08:00:00.000Z'))).rejects.toMatchObject({ code: 'outside-reschedule-window' })
      await expect(dataSource.proposeReschedule(moveJulias('2026-04-27T15:00:00.000Z'))).rejects.toMatchObject({ code: 'outside-reschedule-window' })
      // Tomorrow, Tuesday 3 March 17:00 Warsaw: well inside the 3 days a Lesson Request needs.
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-03T16:00:00.000Z'))).resolves.toMatchObject({ status: 'pending' })
    })

    it('a time the student proposes must be on the grid and inside Availability; the tutor’s needn’t be inside Availability', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      // Wednesday 4 March 10:00 Warsaw is outside Anna's Availability; 18:10 is off the grid.
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-04T09:00:00.000Z'))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-09T17:10:00.000Z'))).rejects.toMatchObject({ code: 'slot-unavailable' })
      // The lesson's own time is no new time.
      await expect(dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_17))).rejects.toMatchObject({ code: 'slot-unavailable' })

      await dataSource.logInAs('tutor-anna')
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-09T17:10:00.000Z'))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-04T09:00:00.000Z'))).resolves.toMatchObject({
        proposedBy: 'tutor',
        start: '2026-03-04T09:00:00.000Z',
      })
    })

    it('a proposed time must not clash with the tutor’s other scheduled lessons, but may overlap the lesson being moved', async () => {
      // Anna teaches Kacper on Monday 9 March, 18:00–19:00 Warsaw.
      const withKacpersLesson = seedWith({
        ...seedParts,
        lessons: [julias, lesson({ id: 'kacper-lesson', tutorId: 'tutor-anna', studentId: 'student-kacper', start: MONDAY_9_MARCH_18 })],
      })
      const { dataSource } = setUp({ seed: withKacpersLesson })
      await dataSource.logInAs('tutor-anna')
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-09T17:30:00.000Z'))).rejects.toMatchObject({ code: 'slot-unavailable' })

      await dataSource.logInAs('student-julia')
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-09T17:30:00.000Z'))).rejects.toMatchObject({ code: 'slot-unavailable' })
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-09T15:30:00.000Z'))).resolves.toMatchObject({ status: 'pending' })
    })

    it('offers the starts each side could propose on a day', async () => {
      const withKacpersLesson = seedWith({
        ...seedParts,
        lessons: [julias, lesson({ id: 'kacper-lesson', tutorId: 'tutor-anna', studentId: 'student-kacper', start: MONDAY_9_MARCH_18 })],
      })
      const { dataSource } = setUp({ seed: withKacpersLesson })
      const query = { target: { kind: 'lesson' as const, lessonId: 'julia-lesson' }, date: '2026-03-09' }

      await dataSource.logInAs('student-julia')
      // Inside 16:00–20:00, clear of Kacper's 18:00–19:00, and not the lesson's own 17:00.
      expect(await dataSource.getRescheduleStarts(query)).toEqual([
        '2026-03-09T15:00:00.000Z',
        '2026-03-09T15:15:00.000Z',
        '2026-03-09T15:30:00.000Z',
        '2026-03-09T15:45:00.000Z',
        '2026-03-09T18:00:00.000Z',
      ])

      await dataSource.logInAs('tutor-anna')
      // Any quarter hour of the day, except the 7 starts clashing with Kacper's lesson and 17:00.
      const tutorStarts = await dataSource.getRescheduleStarts(query)
      expect(tutorStarts).toHaveLength(96 - 7 - 1)
      expect(tutorStarts.at(0)).toBe('2026-03-08T23:00:00.000Z')
      expect(tutorStarts).toContain('2026-03-09T09:00:00.000Z')
    })

    it('only the lesson’s own tutor and student can propose, one proposal at a time, while it is still to come', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          ...seedParts,
          lessons: [
            julias,
            lesson({ id: 'cancelled-lesson', tutorId: 'tutor-anna', studentId: 'student-julia', start: '2026-03-16T16:00:00.000Z', status: 'cancelled', cancelledBy: 'tutor' }),
            lesson({ id: 'past-lesson', tutorId: 'tutor-anna', studentId: 'student-julia', start: '2026-02-23T16:00:00.000Z' }),
          ],
        }),
      })
      await expect(dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_18))).rejects.toMatchObject({ code: 'not-logged-in' })
      await dataSource.logInAs('student-kacper')
      await expect(dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_18))).rejects.toMatchObject({ code: 'not-found' })
      await dataSource.logInAs('tutor-bartek')
      await expect(dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_18))).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('student-julia')
      for (const lessonId of ['cancelled-lesson', 'past-lesson']) {
        await expect(dataSource.proposeReschedule({ target: { kind: 'lesson', lessonId }, start: MONDAY_9_MARCH_18 })).rejects.toMatchObject({ code: 'lesson-not-scheduled' })
      }
      await dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_18))
      await dataSource.logInAs('tutor-anna')
      await expect(dataSource.proposeReschedule(moveJulias('2026-03-09T18:00:00.000Z'))).rejects.toMatchObject({ code: 'reschedule-proposal-already-pending' })
    })
  })

  describe('Reschedule Proposals: the other side answers', () => {
    it('accepting moves the lesson, attaches the answer and notifies the proposer', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const proposal = await dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_18))
      await dataSource.logInAs('tutor-anna')
      clock.advanceBy(60 * 60_000)

      const acceptance = await dataSource.acceptRescheduleProposal(proposal.id, 'Pasuje, do zobaczenia.')

      expect(acceptance.proposal).toMatchObject({
        id: proposal.id,
        status: 'accepted',
        messages: [{ from: 'tutor', text: 'Pasuje, do zobaczenia.', sentAt: '2026-03-02T10:00:00.000Z' }],
      })
      expect(acceptance.lesson).toMatchObject({ id: 'julia-lesson', start: MONDAY_9_MARCH_18, status: 'scheduled', price: 120 })
      expect(await dataSource.listLessons()).toEqual([acceptance.lesson])
      await dataSource.logInAs('student-julia')
      expect(await dataSource.listLessons()).toEqual([acceptance.lesson])
      expect(await dataSource.listRescheduleProposals()).toEqual([acceptance.proposal])
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.rescheduleProposalId, each.createdAt])).toEqual([
        ['reschedule-accepted', proposal.id, '2026-03-02T10:00:00.000Z'],
      ])
    })

    it('declining leaves the lesson as it was, attaches the answer and notifies the proposer', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')
      const proposal = await dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_18, 'Czy możemy godzinę później?'))
      await dataSource.logInAs('student-julia')

      const declined = await dataSource.declineRescheduleProposal(proposal.id, 'Niestety nie mogę.')

      expect(declined).toMatchObject({
        status: 'declined',
        messages: [
          { from: 'tutor', text: 'Czy możemy godzinę później?' },
          { from: 'student', text: 'Niestety nie mogę.' },
        ],
      })
      expect((await dataSource.listLessons()).map((each) => [each.id, each.start, each.status])).toEqual([
        ['julia-lesson', MONDAY_9_MARCH_17, 'scheduled'],
      ])
      await dataSource.logInAs('tutor-anna')
      expect((await dataSource.listNotifications()).map((each) => each.type)).toEqual(['reschedule-declined'])
    })

    it('only the other side answers, and only once', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const proposal = await dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_18))

      await expect(dataSource.acceptRescheduleProposal(proposal.id)).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await dataSource.logInAs('tutor-bartek')
      await expect(dataSource.declineRescheduleProposal(proposal.id)).rejects.toMatchObject({ code: 'not-found' })
      await dataSource.logInAs('tutor-anna')
      await dataSource.declineRescheduleProposal(proposal.id)
      await expect(dataSource.acceptRescheduleProposal(proposal.id)).rejects.toMatchObject({ code: 'reschedule-proposal-not-pending' })
    })

    it('accepting fails when the proposed time was taken meanwhile; pending Lesson Requests didn’t block it', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-kacper')
      const kacpers = await dataSource.createLessonRequest({
        tutorId: 'tutor-anna',
        offeringId: 'tutor-anna-offering-1',
        levelId: 'matura',
        length: 60,
        start: MONDAY_9_MARCH_18,
      })
      await dataSource.logInAs('student-julia')
      const proposal = await dataSource.proposeReschedule(moveJulias(MONDAY_9_MARCH_18))
      await dataSource.logInAs('tutor-anna')
      await dataSource.approveLessonRequest(kacpers.id)

      await expect(dataSource.acceptRescheduleProposal(proposal.id)).rejects.toMatchObject({ code: 'slot-unavailable' })
      expect((await dataSource.listLessons()).map((each) => [each.studentId, each.start])).toEqual([
        ['student-julia', MONDAY_9_MARCH_17],
        ['student-kacper', MONDAY_9_MARCH_18],
      ])
    })

    it('an accepted reschedule inside 2 days doesn’t count as a Late Cancellation', async () => {
      // Julia's lesson is tomorrow, Tuesday 3 March 17:00 Warsaw; Anna once cancelled late before.
      const { dataSource } = setUp({
        seed: seedWith({
          ...seedParts,
          lessons: [
            lesson({ id: 'julia-lesson', tutorId: 'tutor-anna', studentId: 'student-julia', start: '2026-03-03T16:00:00.000Z' }),
            lesson({ id: 'earlier-lesson', tutorId: 'tutor-anna', studentId: 'student-kacper', start: '2026-02-17T16:00:00.000Z', status: 'late-cancelled', cancelledBy: 'tutor' }),
          ],
        }),
      })
      expect((await dataSource.getTutorProfile('tutor-anna')).lateCancellationCount).toBe(1)
      await dataSource.logInAs('tutor-anna')
      const proposal = await dataSource.proposeReschedule(moveJulias('2026-03-03T17:00:00.000Z'))
      await dataSource.logInAs('student-julia')

      await dataSource.acceptRescheduleProposal(proposal.id)

      expect((await dataSource.getTutorProfile('tutor-anna')).lateCancellationCount).toBe(1)
      expect((await dataSource.listLessons()).find((each) => each.id === 'julia-lesson')).toMatchObject({
        start: '2026-03-03T17:00:00.000Z',
        status: 'scheduled',
      })
    })
  })

  describe('Reschedule Proposals: lapsing', () => {
    it('a pending proposal lapses when the lesson starts, and the lesson stays as it was', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')
      const proposal = await dataSource.proposeReschedule(moveJulias('2026-03-10T16:00:00.000Z'))
      await dataSource.logInAs('student-julia')

      clock.set(MONDAY_9_MARCH_17)

      expect(await dataSource.listRescheduleProposals()).toMatchObject([{ id: proposal.id, status: 'lapsed' }])
      await expect(dataSource.acceptRescheduleProposal(proposal.id)).rejects.toMatchObject({ code: 'reschedule-proposal-not-pending' })
      expect((await dataSource.listLessons()).map((each) => each.start)).toEqual([MONDAY_9_MARCH_17])
    })

    it('each proposal says whether the session user may answer it now: only the other side, while it is pending', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')
      await dataSource.proposeReschedule(moveJulias('2026-03-10T16:00:00.000Z'))
      expect((await dataSource.listRescheduleProposals()).map((each) => each.canAnswer)).toEqual([false])

      await dataSource.logInAs('student-julia')
      expect((await dataSource.listRescheduleProposals()).map((each) => each.canAnswer)).toEqual([true])
      clock.set(MONDAY_9_MARCH_17)
      expect((await dataSource.listRescheduleProposals()).map((each) => each.canAnswer)).toEqual([false])
    })

    it('when a pending proposal lapses, both sides are notified, as of the lapse', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')
      const proposal = await dataSource.proposeReschedule(moveJulias('2026-03-10T16:00:00.000Z'))

      clock.set('2026-03-09T18:00:00.000Z')

      const lapsed = (notifications: { type: string; rescheduleProposalId?: string; createdAt: string }[]) =>
        notifications
          .filter((each) => each.type === 'reschedule-lapsed')
          .map((each) => [each.rescheduleProposalId, each.createdAt])
      expect(lapsed(await dataSource.listNotifications())).toEqual([[proposal.id, MONDAY_9_MARCH_17]])
      await dataSource.logInAs('student-julia')
      expect(lapsed(await dataSource.listNotifications())).toEqual([[proposal.id, MONDAY_9_MARCH_17]])
      expect(lapsed(await dataSource.listNotifications())).toHaveLength(1)
    })

    it('a proposal for an earlier time lapses once that time has come', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')
      const proposal = await dataSource.proposeReschedule(moveJulias('2026-03-03T16:00:00.000Z'))

      clock.set('2026-03-03T16:00:00.000Z')

      expect(await dataSource.listRescheduleProposals()).toMatchObject([{ id: proposal.id, status: 'lapsed' }])
    })
  })

  describe('Reschedule Proposals: filling a skipped series date', () => {
    // Anna teaches Kacper on Monday 23 March, 17:30–18:30 Warsaw, so Julia's
    // weekly series (Mondays 17:00, 9–30 March) skips that date.
    const withKacpersLesson = seedWith({
      ...seedParts,
      lessons: [lesson({ id: 'kacper-lesson', tutorId: 'tutor-anna', studentId: 'student-kacper', start: '2026-03-23T16:30:00.000Z' })],
    })
    const SKIPPED = '2026-03-23T16:00:00.000Z'
    /** Tuesday 24 March, 17:00 Warsaw. */
    const TUESDAY_24_MARCH_17 = '2026-03-24T16:00:00.000Z'

    async function approvedSeries(dataSource: Awaited<ReturnType<ContractSetUp>>['dataSource']) {
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.createLessonRequest({
        tutorId: 'tutor-anna',
        offeringId: 'tutor-anna-offering-1',
        levelId: 'matura',
        length: 60,
        start: MONDAY_9_MARCH_17,
        series: { endDate: '2026-03-30' },
      })
      await dataSource.logInAs('tutor-anna')
      return (await dataSource.approveLessonRequest(sent.id)).booking
    }

    it('accepting a proposal for a skipped date creates a lesson in that series', async () => {
      const { dataSource } = setUp({ seed: withKacpersLesson })
      const booking = await approvedSeries(dataSource)
      await dataSource.logInAs('student-julia')
      const proposal = await dataSource.proposeReschedule({
        target: { kind: 'skipped-series-date', bookingId: booking.id, skippedStart: SKIPPED },
        start: TUESDAY_24_MARCH_17,
        message: 'Może we wtorek?',
      })
      expect(proposal).toMatchObject({ originalStart: SKIPPED, start: TUESDAY_24_MARCH_17, status: 'pending', subject: { id: 'matematyka' } })
      await dataSource.logInAs('tutor-anna')

      const acceptance = await dataSource.acceptRescheduleProposal(proposal.id)

      expect(acceptance.lesson).toMatchObject({
        bookingId: booking.id,
        studentId: 'student-julia',
        start: TUESDAY_24_MARCH_17,
        length: 60,
        price: 120,
        status: 'scheduled',
      })
      const [series] = await dataSource.listLessonSeries()
      expect(series.series.skippedStarts).toEqual([])
      expect(series.upcomingLessons.map((each) => each.start)).toEqual([
        '2026-03-09T16:00:00.000Z',
        '2026-03-16T16:00:00.000Z',
        TUESDAY_24_MARCH_17,
        '2026-03-30T15:00:00.000Z',
      ])
    })

    it('only a date the series actually skipped can be filled', async () => {
      const { dataSource } = setUp({ seed: withKacpersLesson })
      const booking = await approvedSeries(dataSource)

      await expect(dataSource.proposeReschedule({
        target: { kind: 'skipped-series-date', bookingId: booking.id, skippedStart: '2026-03-16T16:00:00.000Z' },
        start: TUESDAY_24_MARCH_17,
      })).rejects.toMatchObject({ code: 'not-found' })
    })
  })
}
