import { describe, expect, it } from 'vitest'
import { lesson, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

// now = Monday 2 March 2026, 10:00 Warsaw (the contract default).
const NEXT_MONDAY_17 = '2026-03-09T16:00:00.000Z'

const seed = seedWith({
  tutors: [
    tutor({ id: 'tutor-anna' }),
    tutor({ id: 'tutor-kasia', recordingConsent: false }),
  ],
  students: [
    student({ id: 'student-ola' }),
    student({ id: 'student-kacper', recordingConsent: false }),
  ],
  lessons: [
    lesson({ id: 'both-consent', tutorId: 'tutor-anna', studentId: 'student-ola', start: NEXT_MONDAY_17 }),
    lesson({ id: 'tutor-without', tutorId: 'tutor-kasia', studentId: 'student-ola', start: NEXT_MONDAY_17 }),
    lesson({ id: 'student-without', tutorId: 'tutor-anna', studentId: 'student-kacper', start: '2026-03-09T18:00:00.000Z' }),
  ],
})

export function describeRecordingContract(setUp: ContractSetUp) {
  describe('Recording Consent: whether a Lesson will be recorded', () => {
    it('a Lesson will be recorded only when both its tutor and student have Recording Consent', async () => {
      const { dataSource } = setUp({ seed })

      await dataSource.logInAs('student-ola')
      const olas = await dataSource.listLessons()
      expect(olas.map((each) => [each.id, each.recorded])).toEqual([
        ['both-consent', true],
        ['tutor-without', false],
      ])

      await dataSource.logInAs('tutor-anna')
      const annas = await dataSource.listLessons()
      expect(annas.map((each) => [each.id, each.recorded])).toEqual([
        ['both-consent', true],
        ['student-without', false],
      ])
    })

    it('withdrawing or giving Recording Consent before the lesson changes whether it will be recorded, for both sides', async () => {
      const { dataSource } = setUp({ seed })
      const recorded = async (lessonId: string) =>
        (await dataSource.listLessons()).find((each) => each.id === lessonId)?.recorded

      await dataSource.logInAs('student-ola')
      await dataSource.updateRecordingConsent(false)
      expect(await recorded('both-consent')).toBe(false)
      await dataSource.logInAs('tutor-anna')
      expect(await recorded('both-consent')).toBe(false)

      await dataSource.logInAs('student-kacper')
      await dataSource.updateRecordingConsent(true)
      expect(await recorded('student-without')).toBe(true)
      await dataSource.logInAs('tutor-anna')
      expect(await recorded('student-without')).toBe(true)
    })

    it('changing Recording Consent once a lesson has started no longer changes whether it was recorded', async () => {
      const { dataSource, clock } = setUp({ seed })
      const recorded = async (lessonId: string) =>
        (await dataSource.listLessons()).find((each) => each.id === lessonId)?.recorded

      clock.set(NEXT_MONDAY_17)
      await dataSource.logInAs('student-ola')
      await dataSource.updateRecordingConsent(false)
      expect(await recorded('both-consent')).toBe(true)
      expect(await recorded('tutor-without')).toBe(false)

      await dataSource.logInAs('tutor-kasia')
      await dataSource.updateRecordingConsent(true)
      await dataSource.logInAs('student-ola')
      await dataSource.updateRecordingConsent(true)
      expect(await recorded('tutor-without')).toBe(false)

      // A lesson that hadn't started yet still follows the change.
      await dataSource.logInAs('student-kacper')
      await dataSource.updateRecordingConsent(true)
      expect(await recorded('student-without')).toBe(true)
    })
  })

  describe('Recording Consent: warnings at booking time', () => {
    it('before sending a Lesson Request, a student learns whether lessons with that tutor would be recorded', async () => {
      const { dataSource } = setUp({ seed })

      await dataSource.logInAs('student-ola')
      expect(await dataSource.wouldLessonsBeRecorded('tutor-anna')).toBe(true)
      expect(await dataSource.wouldLessonsBeRecorded('tutor-kasia')).toBe(false)

      await dataSource.logInAs('student-kacper')
      expect(await dataSource.wouldLessonsBeRecorded('tutor-anna')).toBe(false)
    })

    it('only a logged-in student can ask, and only about a tutor', async () => {
      const { dataSource } = setUp({ seed })

      await expect(dataSource.wouldLessonsBeRecorded('tutor-anna')).rejects.toMatchObject({
        code: 'not-logged-in',
      })
      await dataSource.logInAs('tutor-anna')
      await expect(dataSource.wouldLessonsBeRecorded('tutor-kasia')).rejects.toMatchObject({
        code: 'not-allowed-for-role',
      })
      await dataSource.logInAs('student-ola')
      await expect(dataSource.wouldLessonsBeRecorded('student-kacper')).rejects.toMatchObject({
        code: 'not-found',
      })
    })

    it('a Lesson Request shows both sides whether its lesson would be recorded, following consent changes', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-ola')
      await dataSource.createLessonRequest({
        tutorId: 'tutor-kasia',
        offeringId: 'tutor-kasia-offering-1',
        levelId: 'liceum',
        length: 60,
        start: '2026-03-16T15:00:00.000Z',
      })
      await dataSource.createLessonRequest({
        tutorId: 'tutor-anna',
        offeringId: 'tutor-anna-offering-1',
        levelId: 'liceum',
        length: 60,
        start: '2026-03-16T15:00:00.000Z',
      })
      const recordedByTutor = async () =>
        Object.fromEntries((await dataSource.listLessonRequests()).map((each) => [each.tutorId, each.recorded]))

      expect(await recordedByTutor()).toEqual({ 'tutor-anna': true, 'tutor-kasia': false })

      await dataSource.logInAs('tutor-kasia')
      expect(await recordedByTutor()).toEqual({ 'tutor-kasia': false })
      await dataSource.updateRecordingConsent(true)
      expect(await recordedByTutor()).toEqual({ 'tutor-kasia': true })
    })
  })

  describe('lesson room', () => {
    it('the lesson’s tutor and student can enter its room, which says whether it will be recorded', async () => {
      const { dataSource } = setUp({ seed })

      await dataSource.logInAs('student-ola')
      expect(await dataSource.enterLessonRoom('tutor-without')).toMatchObject({
        id: 'tutor-without',
        tutorName: 'tutor-kasia',
        studentName: 'student-ola',
        status: 'scheduled',
        recorded: false,
      })
      await dataSource.logInAs('tutor-anna')
      expect(await dataSource.enterLessonRoom('both-consent')).toMatchObject({
        id: 'both-consent',
        recorded: true,
      })
    })

    it('nobody else can enter a lesson room', async () => {
      const { dataSource } = setUp({ seed })

      await expect(dataSource.enterLessonRoom('both-consent')).rejects.toMatchObject({
        code: 'not-logged-in',
      })
      await dataSource.logInAs('student-kacper')
      await expect(dataSource.enterLessonRoom('both-consent')).rejects.toMatchObject({
        code: 'not-found',
      })
      await dataSource.logInAs('tutor-kasia')
      await expect(dataSource.enterLessonRoom('both-consent')).rejects.toMatchObject({
        code: 'not-found',
      })
    })

    it('only an upcoming lesson has an open room', async () => {
      const ended = seedWith({
        tutors: [tutor({ id: 'tutor-anna' })],
        students: [student({ id: 'student-ola' })],
        lessons: [
          lesson({ id: 'upcoming', tutorId: 'tutor-anna', start: NEXT_MONDAY_17 }),
          lesson({ id: 'cancelled', tutorId: 'tutor-anna', start: NEXT_MONDAY_17, status: 'cancelled', cancelledBy: 'tutor' }),
        ],
      })
      const { dataSource, clock } = setUp({ seed: ended })
      await dataSource.logInAs('student-ola')

      await expect(dataSource.enterLessonRoom('cancelled')).rejects.toMatchObject({
        code: 'lesson-not-scheduled',
      })
      clock.set('2026-03-09T16:59:00.000Z')
      expect(await dataSource.enterLessonRoom('upcoming')).toMatchObject({ status: 'scheduled' })
      clock.set('2026-03-09T17:00:00.000Z')
      await expect(dataSource.enterLessonRoom('upcoming')).rejects.toMatchObject({
        code: 'lesson-not-scheduled',
      })
    })
  })
}
