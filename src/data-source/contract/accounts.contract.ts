import { describe, expect, it } from 'vitest'
import { seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

export function describeAccountsContract(setUp: ContractSetUp) {
  const seed = seedWith({
    tutors: [tutor({ id: 'tutor-anna' })],
    students: [student({ id: 'student-julia' })],
    demoUserIds: ['tutor-anna', 'student-julia'],
  })

  describe('sign-up', () => {
    it('signing up as a Student with Recording Consent creates a logged-in Student', async () => {
      const { dataSource } = setUp({ seed })

      const created = await dataSource.signUp({
        name: 'Zofia Mazur',
        role: 'student',
        recordingConsent: true,
      })

      expect(created).toMatchObject({
        name: 'Zofia Mazur',
        photoUrl: null,
        roles: ['student'],
        recordingConsent: true,
      })
      expect(await dataSource.getSessionUser()).toEqual(created)
    })

    it('signing up without Recording Consent is allowed', async () => {
      const { dataSource } = setUp({ seed })

      const created = await dataSource.signUp({
        name: 'Tomasz Lis',
        role: 'student',
        recordingConsent: false,
      })

      expect(created.recordingConsent).toBe(false)
    })

    it('a signed-up user is offered in the "log in as…" picker and survives a reload', async () => {
      const { dataSource, reload } = setUp({ seed })
      const created = await dataSource.signUp({
        name: 'Zofia Mazur',
        role: 'student',
        recordingConsent: true,
      })

      const reloaded = reload()

      expect((await reloaded.listDemoUsers()).map((each) => each.id)).toEqual([
        'tutor-anna',
        'student-julia',
        created.id,
      ])
      expect(await reloaded.getSessionUser()).toMatchObject({ id: created.id })
    })

    it('signing up as a Tutor creates a Tutor with an empty profile that is not yet in search', async () => {
      const { dataSource } = setUp({ seed })

      const created = await dataSource.signUp({
        name: 'Marek Pietrzak',
        role: 'tutor',
        recordingConsent: true,
      })

      expect(created.roles).toEqual(['tutor'])
      expect(await dataSource.getProfileCompleteness()).toEqual({
        missing: ['photo', 'bio', 'offering', 'availability'],
      })
      expect((await dataSource.searchTutors({})).map((each) => each.tutorId)).toEqual([
        'tutor-anna',
      ])
    })

    it('gives each signed-up user their own id, even with the same name', async () => {
      const { dataSource } = setUp({ seed })

      const first = await dataSource.signUp({ name: 'Jan Nowak', role: 'student', recordingConsent: true })
      const second = await dataSource.signUp({ name: 'Jan Nowak', role: 'student', recordingConsent: true })

      expect(second.id).not.toBe(first.id)
      expect(second.id).not.toBe('tutor-anna')
    })

    it('refuses a sign-up without a name', async () => {
      const { dataSource } = setUp({ seed })

      await expect(
        dataSource.signUp({ name: '   ', role: 'student', recordingConsent: true }),
      ).rejects.toMatchObject({ code: 'name-required' })
      expect(await dataSource.getSessionUser()).toBeNull()
    })

    it('welcomes the new user with a Notification', async () => {
      const { dataSource } = setUp({ seed, now: '2026-03-02T09:00:00.000Z' })

      await dataSource.signUp({ name: 'Zofia Mazur', role: 'student', recordingConsent: true })

      expect(await dataSource.listNotifications()).toMatchObject([
        { type: 'welcome', createdAt: '2026-03-02T09:00:00.000Z', read: false },
      ])
    })
  })

  describe('Recording Consent', () => {
    it('a user can withdraw and later give Recording Consent at any time', async () => {
      const { dataSource, reload } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      expect(await dataSource.updateRecordingConsent(false)).toMatchObject({
        id: 'student-julia',
        recordingConsent: false,
      })
      expect(await reload().getSessionUser()).toMatchObject({ recordingConsent: false })

      await dataSource.updateRecordingConsent(true)
      expect(await dataSource.getSessionUser()).toMatchObject({ recordingConsent: true })
    })

    it('Tutors can change it too', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')

      await dataSource.updateRecordingConsent(false)

      expect(await dataSource.getSessionUser()).toMatchObject({ recordingConsent: false })
    })

    it('refuses a visitor who is not logged in', async () => {
      const { dataSource } = setUp({ seed })

      await expect(dataSource.updateRecordingConsent(false)).rejects.toMatchObject({
        code: 'not-logged-in',
      })
    })
  })
}
