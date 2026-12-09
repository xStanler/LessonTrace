import { describe, expect, it } from 'vitest'
import { notification, PLACEHOLDER_PHOTO, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

export function describeSessionContract(setUp: ContractSetUp) {
  const seed = seedWith({
    tutors: [tutor({ id: 'tutor-anna', name: 'Anna Kowalska' })],
    students: [
      student({ id: 'student-julia', name: 'Julia Zielińska' }),
      student({ id: 'student-kacper', name: 'Kacper Szymański', recordingConsent: false }),
    ],
  })

  describe('session', () => {
    it('lists the seeded Tutors and Students as demo accounts, each with their roles and log-in', async () => {
      const { dataSource } = setUp({ seed })

      const accounts = await dataSource.listDemoAccounts()

      expect(accounts).toEqual([
        {
          user: { id: 'tutor-anna', name: 'Anna Kowalska', photoUrl: PLACEHOLDER_PHOTO, roles: ['tutor'], recordingConsent: true },
          email: 'anna.kowalska@example.com',
          password: 'lekcja-demo',
        },
        {
          user: { id: 'student-julia', name: 'Julia Zielińska', photoUrl: null, roles: ['student'], recordingConsent: true },
          email: 'julia.zielinska@example.com',
          password: 'lekcja-demo',
        },
        {
          user: { id: 'student-kacper', name: 'Kacper Szymański', photoUrl: null, roles: ['student'], recordingConsent: false },
          email: 'kacper.szymanski@example.com',
          password: 'lekcja-demo',
        },
      ])
    })

    it('gives seeded users who share a name e-mails of their own', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          students: [student({ id: 'student-a', name: 'Jan Nowak' }), student({ id: 'student-b', name: 'Jan Nowak' })],
        }),
      })

      expect((await dataSource.listDemoAccounts()).map((each) => each.email)).toEqual([
        'jan.nowak@example.com',
        'jan.nowak2@example.com',
      ])
    })

    it('does not show the password of someone who signed up', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.signUp({
        name: 'Zofia Mazur',
        email: 'zofia@example.com',
        password: 'jej-wlasne-haslo',
        role: 'student',
        recordingConsent: true,
      })

      expect((await dataSource.listDemoAccounts()).at(-1)).toMatchObject({
        email: 'zofia@example.com',
        password: null,
      })
    })

    it('offers only the demo personas the seed names, leaving other users out of the picker', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [tutor({ id: 'tutor-anna' })],
          students: [student({ id: 'student-reviewer' }), student({ id: 'student-julia' })],
          demoUserIds: ['tutor-anna', 'student-julia'],
        }),
      })

      const accounts = await dataSource.listDemoAccounts()

      expect(accounts.map((each) => each.user.id)).toEqual(['tutor-anna', 'student-julia'])
    })

    it('starts logged out, and logging in as a user makes them the session user', async () => {
      const { dataSource } = setUp({ seed })
      expect(await dataSource.getSessionUser()).toBeNull()

      const loggedIn = await dataSource.logInAs('student-julia')

      expect(loggedIn).toMatchObject({ id: 'student-julia', name: 'Julia Zielińska', roles: ['student'] })
      expect(await dataSource.getSessionUser()).toMatchObject({ id: 'student-julia' })
    })

    it('switches users by logging in as someone else', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      await dataSource.logInAs('tutor-anna')

      expect(await dataSource.getSessionUser()).toMatchObject({ id: 'tutor-anna', roles: ['tutor'] })
    })

    it('logs out', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')

      await dataSource.logOut()

      expect(await dataSource.getSessionUser()).toBeNull()
    })

    it('refuses to log in as a user who does not exist', async () => {
      const { dataSource } = setUp({ seed })

      await expect(dataSource.logInAs('nobody')).rejects.toMatchObject({ code: 'not-found' })
      expect(await dataSource.getSessionUser()).toBeNull()
    })

    it('keeps the session and changed data after a reload', async () => {
      const { dataSource, reload } = setUp({
        seed: seedWith({
          students: [student({ id: 'student-julia' })],
          notifications: [notification({ id: 'welcome', recipientId: 'student-julia' })],
        }),
      })
      await dataSource.logInAs('student-julia')
      await dataSource.markNotificationRead('welcome')

      const reloaded = reload()

      expect(await reloaded.getSessionUser()).toMatchObject({ id: 'student-julia' })
      expect(await reloaded.listNotifications()).toMatchObject([{ id: 'welcome', read: true }])
    })

    describe('reset demo data', () => {
      it('restores the seed and logs out, also after a reload', async () => {
        const { dataSource, reload } = setUp({
          seed: seedWith({
            students: [student({ id: 'student-julia' })],
            notifications: [notification({ id: 'welcome', recipientId: 'student-julia' })],
          }),
        })
        await dataSource.logInAs('student-julia')
        await dataSource.markNotificationRead('welcome')

        await dataSource.resetDemoData()

        expect(await dataSource.getSessionUser()).toBeNull()
        const reloaded = reload()
        expect(await reloaded.getSessionUser()).toBeNull()
        await reloaded.logInAs('student-julia')
        expect(await reloaded.listNotifications()).toMatchObject([{ id: 'welcome', read: false }])
      })

      it('regenerates a seed built from the clock, so its dates are current again', async () => {
        const { dataSource, clock } = setUp({
          now: '2026-03-02T09:00:00.000Z',
          seed: (nowIso) =>
            seedWith({
              students: [student({ id: 'student-julia' })],
              notifications: [notification({ id: 'welcome', recipientId: 'student-julia', createdAt: nowIso })],
            }),
        })
        clock.advanceBy(3 * 24 * 60 * 60 * 1000)

        await dataSource.resetDemoData()

        await dataSource.logInAs('student-julia')
        expect(await dataSource.listNotifications()).toMatchObject([
          { id: 'welcome', createdAt: '2026-03-05T09:00:00.000Z' },
        ])
      })
    })
  })
}
