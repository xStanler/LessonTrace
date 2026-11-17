import { describe, expect, it } from 'vitest'
import { seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

export function describeProfileCompletenessContract(setUp: ContractSetUp) {
  const seed = seedWith({
    tutors: [
      tutor({ id: 'tutor-complete' }),
      tutor({ id: 'tutor-new', photoUrl: null, bio: '', offerings: [], availability: [] }),
    ],
    students: [student({ id: 'student-julia' })],
  })

  describe('profile completeness', () => {
    it('tells a tutor which profile items are still missing', async () => {
      const { dataSource } = setUp({ seed })

      await dataSource.logInAs('tutor-new')
      expect(await dataSource.getProfileCompleteness()).toEqual({
        missing: ['photo', 'bio', 'offering', 'availability'],
      })

      await dataSource.logInAs('tutor-complete')
      expect(await dataSource.getProfileCompleteness()).toEqual({ missing: [] })
    })

    it('is for Tutors only: a Student is refused as not allowed for their role', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      await expect(dataSource.getProfileCompleteness()).rejects.toMatchObject({
        code: 'not-allowed-for-role',
      })
    })

    it('refuses a visitor who is not logged in', async () => {
      const { dataSource } = setUp({ seed })

      await expect(dataSource.getProfileCompleteness()).rejects.toMatchObject({
        code: 'not-logged-in',
      })
    })
  })
}
