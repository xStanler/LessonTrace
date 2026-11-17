import { describe, expect, it } from 'vitest'
import { lesson, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

const seed = seedWith({
  tutors: [tutor({ id: 'tutor-anna' })],
  students: [student({ id: 'student-ola' })],
  lessons: [
    // Monday 9 March, 17:00–18:00 Warsaw.
    lesson({ id: 'monday', tutorId: 'tutor-anna', studentId: 'student-ola', start: '2026-03-09T16:00:00.000Z' }),
    lesson({
      id: 'cancelled',
      tutorId: 'tutor-anna',
      studentId: 'student-ola',
      start: '2026-03-09T18:00:00.000Z',
      status: 'cancelled',
      cancelledBy: 'student',
    }),
  ],
})

export function describeLessonsContract(setUp: ContractSetUp) {
  describe('Lessons: completion', () => {
    it('a scheduled Lesson becomes completed once its end has passed, worked out from the clock', async () => {
      const { dataSource, clock } = setUp({ seed })
      await dataSource.logInAs('student-ola')
      const statuses = async () =>
        (await dataSource.listLessons()).map((each) => [each.id, each.status])

      clock.set('2026-03-09T16:59:00.000Z')
      expect(await statuses()).toEqual([
        ['monday', 'scheduled'],
        ['cancelled', 'cancelled'],
      ])

      clock.set('2026-03-09T17:00:00.000Z')
      expect(await statuses()).toEqual([
        ['monday', 'completed'],
        ['cancelled', 'cancelled'],
      ])

      await dataSource.logInAs('tutor-anna')
      expect(await statuses()).toEqual([
        ['monday', 'completed'],
        ['cancelled', 'cancelled'],
      ])
    })
  })
}
