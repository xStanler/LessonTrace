import { describe, expect, it } from 'vitest'
import { lesson, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

// The contract's default now, 2026-03-02T09:00Z, is Monday 10:00 in Warsaw.
// "More than 2 days before the start" means after 2026-03-04T09:00Z.

/** Monday 9 March, 17:00 Warsaw: a week ahead. */
const NEXT_WEEK = '2026-03-09T16:00:00.000Z'
/** Tuesday 3 March, 17:00 Warsaw: 31 hours ahead, inside the 2 days. */
const TOMORROW = '2026-03-03T16:00:00.000Z'

const seed = seedWith({
  tutors: [tutor({ id: 'tutor-anna', name: 'Anna Kowalska' }), tutor({ id: 'tutor-other' })],
  students: [
    student({ id: 'student-julia', name: 'Julia Zielińska' }),
    student({ id: 'student-kacper', name: 'Kacper Szymański' }),
  ],
  lessons: [
    lesson({ id: 'next-week', tutorId: 'tutor-anna', studentId: 'student-julia', start: NEXT_WEEK }),
    lesson({ id: 'tomorrow', tutorId: 'tutor-anna', studentId: 'student-julia', start: TOMORROW }),
  ],
})

async function lessonStatus(dataSource: ReturnType<ContractSetUp>['dataSource'], lessonId: string) {
  return (await dataSource.listLessons()).find((each) => each.id === lessonId)?.status
}

export function describeCancellationContract(setUp: ContractSetUp) {
  describe('Cancellation: more than 2 days ahead', () => {
    it('the student cancels a lesson more than 2 days ahead: it is cancelled and the tutor is notified', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      const cancelled = await dataSource.cancelLesson('next-week')

      expect(cancelled).toMatchObject({ id: 'next-week', status: 'cancelled', cancelledBy: 'student' })
      expect(await lessonStatus(dataSource, 'next-week')).toBe('cancelled')
      await dataSource.logInAs('tutor-anna')
      expect(await lessonStatus(dataSource, 'next-week')).toBe('cancelled')
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.lessonId])).toEqual([
        ['lesson-cancelled', 'next-week'],
      ])
    })

    it('the tutor cancels a lesson more than 2 days ahead: it is cancelled, not counted, and the student is notified', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')

      const cancelled = await dataSource.cancelLesson('next-week')

      expect(cancelled).toMatchObject({ status: 'cancelled', cancelledBy: 'tutor' })
      expect((await dataSource.getTutorProfile('tutor-anna')).lateCancellationCount).toBe(0)
      await dataSource.logInAs('student-julia')
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.lessonId])).toEqual([
        ['lesson-cancelled', 'next-week'],
      ])
    })

    it('nobody else can cancel the lesson', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-kacper')
      await expect(dataSource.cancelLesson('next-week')).rejects.toMatchObject({ code: 'not-found' })
      await dataSource.logInAs('tutor-other')
      await expect(dataSource.cancelLesson('next-week')).rejects.toMatchObject({ code: 'not-found' })
      await dataSource.logOut()
      await expect(dataSource.cancelLesson('next-week')).rejects.toMatchObject({ code: 'not-logged-in' })
    })

    it('a lesson that has started or was already cancelled can’t be cancelled', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')
      await dataSource.cancelLesson('next-week')
      await expect(dataSource.cancelLesson('next-week')).rejects.toMatchObject({ code: 'lesson-not-cancellable' })

      clock.set(TOMORROW)
      await expect(dataSource.cancelLesson('tomorrow')).rejects.toMatchObject({ code: 'lesson-not-cancellable' })
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('scheduled')
    })
  })

  describe('Cancellation: Late Cancellation by the tutor', () => {
    it('the tutor cancels inside 2 days: the lesson is late-cancelled and their public Late Cancellation count grows', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')

      const cancelled = await dataSource.cancelLesson('tomorrow')

      expect(cancelled).toMatchObject({ status: 'late-cancelled', cancelledBy: 'tutor' })
      expect((await dataSource.getTutorProfile('tutor-anna')).lateCancellationCount).toBe(1)
      await dataSource.logInAs('student-julia')
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('late-cancelled')
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.lessonId])).toEqual([
        ['lesson-late-cancelled', 'tomorrow'],
      ])
    })

    it('exactly 2 days before the start is already inside the window', async () => {
      const { dataSource } = setUp({ seed, now: '2026-03-07T16:00:00.000Z' })
      await dataSource.logInAs('tutor-anna')

      await expect(dataSource.cancelLesson('next-week')).resolves.toMatchObject({ status: 'late-cancelled' })
    })

    it('a student can’t cancel inside 2 days directly: they need a late-cancellation request', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      await expect(dataSource.cancelLesson('tomorrow')).rejects.toMatchObject({ code: 'late-cancellation-needs-request' })
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('scheduled')
    })

    it('a minute more than 2 days ahead, the student still cancels freely', async () => {
      const { dataSource } = setUp({ seed, now: '2026-03-07T15:59:00.000Z' })
      await dataSource.logInAs('student-julia')

      await expect(dataSource.cancelLesson('next-week')).resolves.toMatchObject({ status: 'cancelled' })
    })
  })

  describe('Cancellation: the student’s late-cancellation request', () => {
    it('the student requests a Late Cancellation with a message: it is pending, the tutor is notified and the lesson stays scheduled', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      const sent = await dataSource.requestLateCancellation('tomorrow', '  Jestem chora.  ')

      expect(sent).toMatchObject({
        lessonId: 'tomorrow',
        studentId: 'student-julia',
        tutorId: 'tutor-anna',
        message: 'Jestem chora.',
        status: 'pending',
        createdAt: '2026-03-02T09:00:00.000Z',
        lesson: { id: 'tomorrow', status: 'scheduled' },
      })
      expect(await dataSource.listLateCancellationRequests()).toEqual([sent])
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('scheduled')
      await dataSource.logInAs('tutor-anna')
      expect((await dataSource.listLateCancellationRequests()).map((each) => each.id)).toEqual([sent.id])
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.lateCancellationRequestId])).toEqual([
        ['late-cancellation-requested', sent.id],
      ])
    })

    it('the tutor approves: the lesson is late-cancelled by the student and not counted against the tutor', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.requestLateCancellation('tomorrow')
      await dataSource.logInAs('tutor-anna')

      const approved = await dataSource.approveLateCancellationRequest(sent.id)

      expect(approved).toMatchObject({ status: 'approved', lesson: { status: 'late-cancelled', cancelledBy: 'student' } })
      expect((await dataSource.getTutorProfile('tutor-anna')).lateCancellationCount).toBe(0)
      await dataSource.logInAs('student-julia')
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('late-cancelled')
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.lateCancellationRequestId])).toEqual([
        ['late-cancellation-approved', sent.id],
      ])
    })

    it('the tutor declines with a message: the lesson stays scheduled and the student sees why', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.requestLateCancellation('tomorrow')
      await dataSource.logInAs('tutor-anna')

      const declined = await dataSource.declineLateCancellationRequest(sent.id, 'Mamy jutro powtórkę przed sprawdzianem.')

      expect(declined).toMatchObject({
        status: 'declined',
        messages: [{ from: 'tutor', text: 'Mamy jutro powtórkę przed sprawdzianem.', sentAt: '2026-03-02T09:00:00.000Z' }],
        lesson: { status: 'scheduled' },
      })
      await dataSource.logInAs('student-julia')
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('scheduled')
      expect(await dataSource.listLateCancellationRequests()).toMatchObject([{ id: declined.id, status: 'declined', messages: declined.messages }])
      expect((await dataSource.listNotifications()).map((each) => each.type)).toEqual(['late-cancellation-declined'])
    })

    it('a late-cancellation request is only for the lesson’s student, inside the 2 days, before the start, one at a time', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')
      await expect(dataSource.requestLateCancellation('tomorrow')).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await dataSource.logInAs('student-kacper')
      await expect(dataSource.requestLateCancellation('tomorrow')).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('student-julia')
      // More than 2 days ahead, the student simply cancels.
      await expect(dataSource.requestLateCancellation('next-week')).rejects.toMatchObject({ code: 'cancellation-not-late' })
      await dataSource.requestLateCancellation('tomorrow')
      await expect(dataSource.requestLateCancellation('tomorrow')).rejects.toMatchObject({ code: 'late-cancellation-already-requested' })

      clock.set('2026-03-09T16:00:00.000Z')
      await expect(dataSource.requestLateCancellation('next-week')).rejects.toMatchObject({ code: 'lesson-not-cancellable' })
    })

    it('only the lesson’s tutor answers, once', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.requestLateCancellation('tomorrow')
      await expect(dataSource.approveLateCancellationRequest(sent.id)).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await dataSource.logInAs('tutor-other')
      await expect(dataSource.approveLateCancellationRequest(sent.id)).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('tutor-anna')
      await dataSource.declineLateCancellationRequest(sent.id)
      await expect(dataSource.approveLateCancellationRequest(sent.id)).rejects.toMatchObject({ code: 'late-cancellation-request-not-pending' })
    })

    it('a pending late-cancellation request lapses when the lesson starts, and the lesson stays as it was', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.requestLateCancellation('tomorrow')
      await dataSource.logInAs('tutor-anna')

      clock.set(TOMORROW)

      expect(await dataSource.listLateCancellationRequests()).toMatchObject([{ id: sent.id, status: 'lapsed' }])
      await expect(dataSource.approveLateCancellationRequest(sent.id)).rejects.toMatchObject({ code: 'late-cancellation-request-not-pending' })
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('scheduled')
      clock.advanceBy(60 * 60_000)
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('completed')
    })

    it('each late-cancellation request says whether the session user may answer it now: only its tutor, while it is pending', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      await dataSource.requestLateCancellation('tomorrow')
      expect((await dataSource.listLateCancellationRequests()).map((each) => each.canAnswer)).toEqual([false])

      await dataSource.logInAs('tutor-anna')
      expect((await dataSource.listLateCancellationRequests()).map((each) => each.canAnswer)).toEqual([true])
      clock.set(TOMORROW)
      expect((await dataSource.listLateCancellationRequests()).map((each) => each.canAnswer)).toEqual([false])
    })

    it('when a pending late-cancellation request lapses, the student and the tutor are notified, as of the lesson start', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.requestLateCancellation('tomorrow')

      clock.set('2026-03-03T18:00:00.000Z')

      const lapsed = async () =>
        (await dataSource.listNotifications())
          .filter((each) => each.type === 'late-cancellation-lapsed')
          .map((each) => [each.lateCancellationRequestId, each.lessonId, each.createdAt])
      expect(await lapsed()).toEqual([[sent.id, 'tomorrow', TOMORROW]])
      expect(await lapsed()).toHaveLength(1)
      await dataSource.logInAs('tutor-anna')
      expect(await lapsed()).toEqual([[sent.id, 'tomorrow', TOMORROW]])
    })
  })

  describe('Cancellation: Lesson Series', () => {
    // Anna teaches Mondays 16:00–20:00 Warsaw; Julia books 17:00 weekly from 9 March, until cancelled.
    const seriesSeed = seedWith({
      tutors: [tutor({ id: 'tutor-anna', name: 'Anna Kowalska' }), tutor({ id: 'tutor-other' })],
      students: [student({ id: 'student-julia', name: 'Julia Zielińska' })],
    })

    async function bookSeriesUntilCancelled(dataSource: ReturnType<ContractSetUp>['dataSource']) {
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.createLessonRequest({
        tutorId: 'tutor-anna',
        offeringId: 'tutor-anna-offering-1',
        levelId: 'liceum',
        length: 60,
        start: NEXT_WEEK,
        series: { endDate: null },
      })
      await dataSource.logInAs('tutor-anna')
      return (await dataSource.approveLessonRequest(sent.id)).booking
    }

    const scheduledStarts = async (dataSource: ReturnType<ContractSetUp>['dataSource']) =>
      (await dataSource.listLessons()).filter((each) => each.status === 'scheduled').map((each) => each.start)

    it('cancelling one lesson of a series cancels only that lesson; the series keeps running and topping up', async () => {
      const { dataSource, clock } = setUp({ seed: seriesSeed })
      await bookSeriesUntilCancelled(dataSource)
      const second = (await dataSource.listLessons()).at(1)
      if (second === undefined) throw new Error('The series has no second lesson')

      await dataSource.cancelLesson(second.id)

      const series = (await dataSource.listLessonSeries()).at(0)
      expect(series).toMatchObject({ status: 'active' })
      expect(series?.upcomingLessons.map((each) => each.start)).not.toContain(second.start)
      expect(series?.upcomingLessons).toHaveLength(6)
      clock.advanceBy(7 * 24 * 60 * 60_000)
      expect((await scheduledStarts(dataSource)).at(-1)).toBe('2026-04-27T15:00:00.000Z')
      expect(await lessonStatus(dataSource, second.id)).toBe('cancelled')
    })

    it('cancelling the whole series removes all its future lessons, keeps past ones, notifies the other side and stops the rolling top-up', async () => {
      const { dataSource, clock } = setUp({ seed: seriesSeed })
      const booking = await bookSeriesUntilCancelled(dataSource)
      // The first lesson, on 9 March, has taken place.
      clock.set('2026-03-10T09:00:00.000Z')
      await dataSource.logInAs('student-julia')

      const cancelled = await dataSource.cancelLessonSeries(booking.id)

      expect(cancelled).toMatchObject({
        id: booking.id,
        status: 'cancelled',
        cancelledBy: 'student',
        cancelledAt: '2026-03-10T09:00:00.000Z',
        upcomingLessons: [],
      })
      expect((await dataSource.listLessons()).map((each) => [each.start, each.status])).toEqual([
        ['2026-03-09T16:00:00.000Z', 'completed'],
      ])
      clock.advanceBy(14 * 24 * 60 * 60_000)
      expect(await dataSource.listLessons()).toHaveLength(1)
      await dataSource.logInAs('tutor-anna')
      expect(await dataSource.listLessonSeries()).toMatchObject([{ id: booking.id, status: 'cancelled' }])
      expect(await dataSource.listLessons()).toHaveLength(1)
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.bookingId])).toContainEqual([
        'lesson-series-cancelled',
        booking.id,
      ])
    })

    it('the tutor can cancel the series too, and its freed times can be requested again', async () => {
      const { dataSource } = setUp({ seed: seriesSeed })
      const booking = await bookSeriesUntilCancelled(dataSource)

      await dataSource.cancelLessonSeries(booking.id)

      await dataSource.logInAs('student-julia')
      expect(await dataSource.listLessons()).toEqual([])
      expect((await dataSource.listNotifications()).map((each) => each.type)).toContain('lesson-series-cancelled')
      const week = await dataSource.getRequestableStarts({ tutorId: 'tutor-anna', length: 60, weekStart: '2026-03-09' })
      expect(week.days[0]?.starts).toContain(NEXT_WEEK)
    })

    it('cancelling the series lapses pending Reschedule Proposals for its lessons and its skipped dates', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          ...seriesSeed,
          tutors: [tutor({ id: 'tutor-anna', name: 'Anna Kowalska' })],
          students: [student({ id: 'student-julia' }), student({ id: 'student-kacper' })],
          // Monday 16 March, 17:00 Warsaw: Julia's series skips that date.
          lessons: [lesson({ id: 'kacper-lesson', tutorId: 'tutor-anna', studentId: 'student-kacper', start: '2026-03-16T16:00:00.000Z' })],
        }),
      })
      const booking = await bookSeriesUntilCancelled(dataSource)
      const first = (await dataSource.listLessons()).find((each) => each.start === NEXT_WEEK)
      if (first === undefined) throw new Error('The series has no first lesson')
      await dataSource.logInAs('student-julia')
      const moveFirst = await dataSource.proposeReschedule({ target: { kind: 'lesson', lessonId: first.id }, start: '2026-03-09T17:00:00.000Z' })
      const fillSkipped = await dataSource.proposeReschedule({
        target: { kind: 'skipped-series-date', bookingId: booking.id, skippedStart: '2026-03-16T16:00:00.000Z' },
        start: '2026-03-16T17:00:00.000Z',
      })
      await dataSource.logInAs('tutor-anna')

      await dataSource.cancelLessonSeries(booking.id)

      const statuses = Object.fromEntries((await dataSource.listRescheduleProposals()).map((each) => [each.id, each.status]))
      expect(statuses).toEqual({ [moveFirst.id]: 'lapsed', [fillSkipped.id]: 'lapsed' })
      await expect(dataSource.acceptRescheduleProposal(fillSkipped.id)).rejects.toMatchObject({ code: 'reschedule-proposal-not-pending' })
      expect((await dataSource.listLessons()).map((each) => each.id)).toEqual(['kacper-lesson'])
      await expect(dataSource.proposeReschedule({
        target: { kind: 'skipped-series-date', bookingId: booking.id, skippedStart: '2026-03-16T16:00:00.000Z' },
        start: '2026-03-16T18:00:00.000Z',
      })).rejects.toMatchObject({ code: 'lesson-series-not-active' })
    })

    it('the student cancelling the series inside the 2 days: lessons within 2 days get a late-cancellation request and stay scheduled, later ones are removed', async () => {
      const { dataSource, clock } = setUp({ seed: seriesSeed })
      const booking = await bookSeriesUntilCancelled(dataSource)
      // Sunday 8 March, 10:00 Warsaw: the 9 March lesson is 31 hours away.
      clock.set('2026-03-08T09:00:00.000Z')
      await dataSource.logInAs('student-julia')

      const cancelled = await dataSource.cancelLessonSeries(booking.id)

      expect(cancelled).toMatchObject({ status: 'cancelled', cancelledBy: 'student' })
      expect((await dataSource.listLessons()).map((each) => [each.start, each.status])).toEqual([
        [NEXT_WEEK, 'scheduled'],
      ])
      const requests = await dataSource.listLateCancellationRequests()
      expect(requests).toMatchObject([{ status: 'pending', lesson: { start: NEXT_WEEK } }])
      await dataSource.logInAs('tutor-anna')
      expect((await dataSource.listNotifications()).map((each) => each.type)).toEqual(
        expect.arrayContaining(['lesson-series-cancelled', 'late-cancellation-requested']),
      )
      await dataSource.approveLateCancellationRequest(requests[0]?.id ?? '')
      expect((await dataSource.getTutorProfile('tutor-anna')).lateCancellationCount).toBe(0)
    })

    it('the tutor cancelling the series inside the 2 days: lessons within 2 days are Late Cancellations on their profile, later ones are removed', async () => {
      const { dataSource, clock } = setUp({ seed: seriesSeed })
      const booking = await bookSeriesUntilCancelled(dataSource)
      clock.set('2026-03-08T09:00:00.000Z')

      await dataSource.cancelLessonSeries(booking.id)

      expect((await dataSource.listLessons()).map((each) => [each.start, each.status, each.cancelledBy])).toEqual([
        [NEXT_WEEK, 'late-cancelled', 'tutor'],
      ])
      expect((await dataSource.getTutorProfile('tutor-anna')).lateCancellationCount).toBe(1)
      await dataSource.logInAs('student-julia')
      expect((await dataSource.listNotifications()).map((each) => each.type)).toEqual(
        expect.arrayContaining(['lesson-series-cancelled', 'lesson-late-cancelled']),
      )
    })

    it('a series is cancelled once, and only by its tutor or student', async () => {
      const { dataSource } = setUp({ seed: seriesSeed })
      const booking = await bookSeriesUntilCancelled(dataSource)
      await dataSource.logInAs('tutor-other')
      await expect(dataSource.cancelLessonSeries(booking.id)).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('tutor-anna')
      await dataSource.cancelLessonSeries(booking.id)
      await expect(dataSource.cancelLessonSeries(booking.id)).rejects.toMatchObject({ code: 'lesson-series-not-active' })
    })
  })

  describe('Cancellation: what each side may do with a lesson', () => {
    const options = async (dataSource: ReturnType<ContractSetUp>['dataSource']) =>
      Object.fromEntries(
        (await dataSource.listLessons()).map((each) => [each.id, [each.cancellation, each.canMarkNoShow]]),
      )

    it('each lesson says how its tutor or student may cancel it now, and whether the tutor may mark a No-show', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('student-julia')
      expect(await options(dataSource)).toEqual({
        tomorrow: ['request-late-cancellation', false],
        'next-week': ['cancel', false],
      })
      await dataSource.requestLateCancellation('tomorrow')
      expect((await options(dataSource)).tomorrow).toEqual([null, false])

      await dataSource.logInAs('tutor-anna')
      expect(await options(dataSource)).toEqual({
        tomorrow: ['late-cancel', false],
        'next-week': ['cancel', false],
      })

      clock.set('2026-03-03T16:15:00.000Z')
      expect(await options(dataSource)).toEqual({
        tomorrow: [null, true],
        'next-week': ['cancel', false],
      })
      await dataSource.logInAs('student-julia')
      expect((await options(dataSource)).tomorrow).toEqual([null, false])
    })
  })

  describe('No-show', () => {
    it('from 15 minutes after the start, the tutor marks a No-show: the student sees it and is notified, the public profile doesn’t', async () => {
      const { dataSource } = setUp({ seed, now: '2026-03-03T16:15:00.000Z' })
      await dataSource.logInAs('tutor-anna')
      const profileBefore = await dataSource.getTutorProfile('tutor-anna')

      const marked = await dataSource.markNoShow('tomorrow')

      expect(marked).toMatchObject({ id: 'tomorrow', status: 'no-show' })
      expect(await dataSource.getTutorProfile('tutor-anna')).toEqual(profileBefore)
      await dataSource.logInAs('student-julia')
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('no-show')
      expect((await dataSource.listNotifications()).map((each) => [each.type, each.lessonId])).toEqual([
        ['lesson-marked-no-show', 'tomorrow'],
      ])
      await dataSource.logInAs('student-kacper')
      expect(await dataSource.listLessons()).toEqual([])
    })

    it('a No-show can’t be marked earlier than 15 minutes after the start, and can still be marked after the lesson’s end', async () => {
      const { dataSource, clock } = setUp({ seed, now: '2026-03-03T16:14:00.000Z' })
      await dataSource.logInAs('tutor-anna')

      await expect(dataSource.markNoShow('tomorrow')).rejects.toMatchObject({ code: 'no-show-too-early' })
      await expect(dataSource.markNoShow('next-week')).rejects.toMatchObject({ code: 'no-show-too-early' })

      clock.set('2026-03-03T18:00:00.000Z')
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('completed')
      await expect(dataSource.markNoShow('tomorrow')).resolves.toMatchObject({ status: 'no-show' })
    })

    it('a No-show can be marked until 24 hours after the lesson’s end, not later', async () => {
      // The lesson on 3 March ends at 17:00Z.
      const { dataSource, clock } = setUp({ seed, now: '2026-03-04T17:00:00.000Z' })
      await dataSource.logInAs('tutor-anna')
      expect((await dataSource.listLessons()).find((each) => each.id === 'tomorrow')?.canMarkNoShow).toBe(true)

      clock.advanceBy(60_000)

      expect((await dataSource.listLessons()).find((each) => each.id === 'tomorrow')?.canMarkNoShow).toBe(false)
      await expect(dataSource.markNoShow('tomorrow')).rejects.toMatchObject({ code: 'no-show-window-closed' })
      expect(await lessonStatus(dataSource, 'tomorrow')).toBe('completed')
    })

    it('a No-show can’t be marked once the student has submitted the lesson’s Quiz', async () => {
      const { dataSource } = setUp({
        seed: { ...seed, quizResults: [{ lessonId: 'tomorrow', submittedAt: '2026-03-03T18:00:00.000Z', answers: {} }] },
        now: '2026-03-03T19:00:00.000Z',
      })
      await dataSource.logInAs('tutor-anna')

      expect((await dataSource.listLessons()).find((each) => each.id === 'tomorrow')?.canMarkNoShow).toBe(false)
      await expect(dataSource.markNoShow('tomorrow')).rejects.toMatchObject({ code: 'no-show-after-quiz' })
    })

    it('only the lesson’s tutor marks a No-show, and only on a lesson that wasn’t cancelled or marked already', async () => {
      const { dataSource } = setUp({ seed, now: '2026-03-03T16:30:00.000Z' })
      await dataSource.logInAs('student-julia')
      await expect(dataSource.markNoShow('tomorrow')).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await dataSource.logInAs('tutor-other')
      await expect(dataSource.markNoShow('tomorrow')).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('tutor-anna')
      await dataSource.markNoShow('tomorrow')
      await expect(dataSource.markNoShow('tomorrow')).rejects.toMatchObject({ code: 'lesson-not-scheduled' })
      await dataSource.cancelLesson('next-week')
      await expect(dataSource.markNoShow('next-week')).rejects.toMatchObject({ code: 'lesson-not-scheduled' })
    })
  })
}
