import { describe, expect, it } from 'vitest'
import type { CreateLessonRequestInput } from '@/domain/requests'
import {
  availabilityWindow,
  lesson,
  lessonRequest,
  offering,
  seedWith,
  student,
  tutor,
} from './fixtures'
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

/** Monday 9 March, 17:00 Warsaw: a week ahead, inside Anna's Monday window. */
const NEXT_MONDAY_17 = '2026-03-09T16:00:00.000Z'

function request(overrides: Partial<CreateLessonRequestInput> = {}): CreateLessonRequestInput {
  return {
    tutorId: 'tutor-anna',
    offeringId: 'tutor-anna-offering-1',
    levelId: 'matura',
    length: 90,
    start: NEXT_MONDAY_17,
    ...overrides,
  }
}

/** Julia sends a Lesson Request, then Anna is logged in to answer it. */
async function pendingRequest(
  dataSource: ReturnType<ContractSetUp>['dataSource'],
  overrides: Partial<CreateLessonRequestInput> = {},
) {
  await dataSource.logInAs('student-julia')
  const sent = await dataSource.createLessonRequest(request(overrides))
  await dataSource.logInAs('tutor-anna')
  return sent
}

export function describeRequestAnswersContract(setUp: ContractSetUp) {
  describe('Lesson Requests: the tutor approves', () => {
    it('approving creates a single-lesson Booking and a scheduled Lesson priced like the request', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource)

      const approval = await dataSource.approveLessonRequest(sent.id)

      expect(approval.request).toMatchObject({ id: sent.id, status: 'approved' })
      expect(approval.booking).toMatchObject({
        kind: 'single',
        tutorId: 'tutor-anna',
        studentId: 'student-julia',
        lessonRequestId: sent.id,
        createdAt: '2026-03-02T09:00:00.000Z',
      })
      expect(approval.lessons).toEqual([
        {
          id: expect.any(String) as string,
          bookingId: approval.booking.id,
          tutorId: 'tutor-anna',
          tutorName: 'Anna Kowalska',
          studentId: 'student-julia',
          studentName: 'Julia Zielińska',
          offeringId: 'tutor-anna-offering-1',
          subject: { id: 'matematyka', name: 'Matematyka' },
          levelId: 'matura',
          level: { id: 'matura', name: 'Matura' },
          start: NEXT_MONDAY_17,
          length: 90,
          // 120 zł/h × 90 min / 60
          price: 180,
          status: 'scheduled',
          recorded: true,
          // A week ahead, the tutor may still cancel freely.
          cancellation: 'cancel',
          canMarkNoShow: false,
        },
      ])
    })

    it('the approved Lesson appears among both the tutor’s and the student’s lessons, and no one else’s', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      const { lessons } = await dataSource.approveLessonRequest(sent.id)

      expect(await dataSource.listLessons()).toEqual(lessons)
      await dataSource.logInAs('student-julia')
      expect(await dataSource.listLessons()).toEqual(lessons)
      await dataSource.logInAs('student-kacper')
      expect(await dataSource.listLessons()).toEqual([])
      await dataSource.logInAs('tutor-other')
      expect(await dataSource.listLessons()).toEqual([])
    })

    it('the approved slot shows as booked on the Tutor Profile calendar, without saying who booked it', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      await dataSource.approveLessonRequest(sent.id)
      await dataSource.logOut()

      const week = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna', weekStart: '2026-03-09' })

      // Monday 16:00–20:00 Warsaw with the lesson at 17:00–18:30.
      expect(week.days[0]?.slots).toEqual([
        { start: '2026-03-09T15:00:00.000Z', end: '2026-03-09T16:00:00.000Z', status: 'free' },
        { start: '2026-03-09T16:00:00.000Z', end: '2026-03-09T17:30:00.000Z', status: 'booked' },
        { start: '2026-03-09T17:30:00.000Z', end: '2026-03-09T19:00:00.000Z', status: 'free' },
      ])
    })

    it('notifies the student that the request was approved', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource)
      clock.advanceBy(60 * 60_000)

      await dataSource.approveLessonRequest(sent.id)

      await dataSource.logInAs('student-julia')
      expect(await dataSource.listNotifications()).toEqual([
        {
          id: expect.any(String) as string,
          recipientId: 'student-julia',
          type: 'lesson-request-approved',
          lessonRequestId: sent.id,
          createdAt: '2026-03-02T10:00:00.000Z',
          read: false,
        },
      ])
    })

    it('refuses to approve a request whose time now overlaps one of the tutor’s scheduled lessons', async () => {
      const { dataSource } = setUp({
        seed: {
          ...seed,
          lessonRequests: [
            lessonRequest({ id: 'kacper-request', tutorId: 'tutor-anna', studentId: 'student-kacper', start: NEXT_MONDAY_17 }),
          ],
          // Booked since: Monday 9 March 17:30–18:30 Warsaw, with Julia.
          lessons: [lesson({ id: 'taken', tutorId: 'tutor-anna', studentId: 'student-julia', start: '2026-03-09T16:30:00.000Z' })],
        },
      })
      await dataSource.logInAs('tutor-anna')

      await expect(dataSource.approveLessonRequest('kacper-request')).rejects.toMatchObject({ code: 'slot-unavailable' })
      expect((await dataSource.listLessonRequests()).map((each) => each.status)).toEqual(['pending'])
      expect((await dataSource.listLessons()).map((each) => each.id)).toEqual(['taken'])
    })
  })

  describe('Lesson Requests: the tutor declines', () => {
    it('declining sets the request `declined` with the tutor’s message attached, and books nothing', async () => {
      const { dataSource, clock } = setUp({ seed })
      const sent = await pendingRequest(dataSource, { message: 'Chcę powtórzyć całki.' })
      clock.advanceBy(60 * 60_000)

      const declined = await dataSource.declineLessonRequest(sent.id, '  W tym tygodniu nie dam rady.  ')

      expect(declined).toMatchObject({
        id: sent.id,
        status: 'declined',
        message: 'Chcę powtórzyć całki.',
        messages: [
          { from: 'tutor', text: 'W tym tygodniu nie dam rady.', sentAt: '2026-03-02T10:00:00.000Z' },
        ],
      })
      expect(await dataSource.listLessons()).toEqual([])
      await dataSource.logInAs('student-julia')
      expect(await dataSource.listLessonRequests()).toEqual([declined])
      expect(await dataSource.listLessons()).toEqual([])
    })

    it('attaches no message when the tutor writes none or only spaces', async () => {
      const { dataSource } = setUp({ seed })
      const first = await pendingRequest(dataSource)
      const second = await pendingRequest(dataSource, { start: '2026-03-16T16:00:00.000Z' })

      const without = await dataSource.declineLessonRequest(first.id)
      const blank = await dataSource.declineLessonRequest(second.id, '   ')

      expect([without.messages, blank.messages]).toEqual([[], []])
    })

    it('notifies the student that the request was declined', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource)

      await dataSource.declineLessonRequest(sent.id)

      await dataSource.logInAs('student-julia')
      expect(await dataSource.listNotifications()).toEqual([
        {
          id: expect.any(String) as string,
          recipientId: 'student-julia',
          type: 'lesson-request-declined',
          lessonRequestId: sent.id,
          createdAt: '2026-03-02T09:00:00.000Z',
          read: false,
        },
      ])
    })
  })

  describe('Lesson Requests: what each side may do', () => {
    const at = (status: 'pending' | 'countered' | 'counter-declined' | 'approved', id: string) =>
      lessonRequest({
        id,
        tutorId: 'tutor-anna',
        studentId: 'student-julia',
        start: NEXT_MONDAY_17,
        status,
        ...(status === 'countered'
          ? { counterProposal: { start: '2026-03-16T16:00:00.000Z', sentAt: '2026-03-02T09:00:00.000Z' } }
          : {}),
      })
    const withRequests = seedWith({
      ...seed,
      tutors: [tutor({ id: 'tutor-anna' })],
      students: [student({ id: 'student-julia' })],
      lessonRequests: [at('pending', 'pending'), at('countered', 'countered'), at('counter-declined', 'counter-declined'), at('approved', 'approved')],
    })
    const actions = async (dataSource: ReturnType<ContractSetUp>['dataSource']) =>
      Object.fromEntries((await dataSource.listLessonRequests()).map((each) => [each.id, each.actions]))
    const none = {
      approve: false,
      decline: false,
      counterPropose: false,
      withdraw: false,
      acceptCounterProposal: false,
      declineCounterProposal: false,
    }

    it('each request says what the session user may do with it now', async () => {
      const { dataSource } = setUp({ seed: withRequests })
      await dataSource.logInAs('tutor-anna')
      expect(await actions(dataSource)).toEqual({
        pending: { ...none, approve: true, decline: true, counterPropose: true },
        countered: none,
        'counter-declined': { ...none, approve: true, decline: true },
        approved: none,
      })

      await dataSource.logInAs('student-julia')
      expect(await actions(dataSource)).toEqual({
        pending: { ...none, withdraw: true },
        countered: { ...none, acceptCounterProposal: true, declineCounterProposal: true },
        'counter-declined': none,
        approved: none,
      })
    })
  })

  describe('Lesson Requests: who may answer', () => {
    it('only the request’s tutor can approve or decline it', async () => {
      const { dataSource } = setUp({ seed })
      const sent = await pendingRequest(dataSource)

      await dataSource.logOut()
      await expect(dataSource.approveLessonRequest(sent.id)).rejects.toMatchObject({ code: 'not-logged-in' })
      await expect(dataSource.declineLessonRequest(sent.id)).rejects.toMatchObject({ code: 'not-logged-in' })

      await dataSource.logInAs('student-julia')
      await expect(dataSource.approveLessonRequest(sent.id)).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await expect(dataSource.declineLessonRequest(sent.id)).rejects.toMatchObject({ code: 'not-allowed-for-role' })

      // Another tutor can't even see it.
      await dataSource.logInAs('tutor-other')
      await expect(dataSource.approveLessonRequest(sent.id)).rejects.toMatchObject({ code: 'not-found' })
      await expect(dataSource.declineLessonRequest(sent.id)).rejects.toMatchObject({ code: 'not-found' })
      await expect(dataSource.approveLessonRequest('nonexistent')).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('student-julia')
      expect(await dataSource.listLessonRequests()).toEqual([sent])
      expect(await dataSource.listLessons()).toEqual([])
    })

    it('a request already approved or declined can’t be answered again', async () => {
      const { dataSource } = setUp({ seed })
      const approved = await pendingRequest(dataSource)
      const declined = await pendingRequest(dataSource, { start: '2026-03-16T16:00:00.000Z' })
      await dataSource.approveLessonRequest(approved.id)
      await dataSource.declineLessonRequest(declined.id)

      await expect(dataSource.approveLessonRequest(approved.id)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
      await expect(dataSource.declineLessonRequest(approved.id)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })
      await expect(dataSource.approveLessonRequest(declined.id)).rejects.toMatchObject({ code: 'lesson-request-not-pending' })

      expect((await dataSource.listLessonRequests()).map((each) => each.status)).toEqual(['declined', 'approved'])
      expect(await dataSource.listLessons()).toHaveLength(1)
    })
  })
}
