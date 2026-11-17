import { describe, expect, it } from 'vitest'
import { notification, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

export function describeNotificationsContract(setUp: ContractSetUp) {
  const seed = seedWith({
    tutors: [tutor({ id: 'tutor-anna' })],
    students: [student({ id: 'student-julia' })],
    notifications: [
      notification({ id: 'older', recipientId: 'student-julia', createdAt: '2026-02-27T10:00:00.000Z', read: true }),
      notification({ id: 'newer', recipientId: 'student-julia', createdAt: '2026-03-01T10:00:00.000Z' }),
      notification({ id: 'for-anna', recipientId: 'tutor-anna' }),
    ],
  })

  describe('notifications', () => {
    it('lists only the session user’s notifications, newest first, with their read flag', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      const notifications = await dataSource.listNotifications()

      expect(notifications).toEqual([
        { id: 'newer', recipientId: 'student-julia', type: 'welcome', createdAt: '2026-03-01T10:00:00.000Z', read: false },
        { id: 'older', recipientId: 'student-julia', type: 'welcome', createdAt: '2026-02-27T10:00:00.000Z', read: true },
      ])
    })

    it('refuses to list notifications when nobody is logged in', async () => {
      const { dataSource } = setUp({ seed })

      await expect(dataSource.listNotifications()).rejects.toMatchObject({ code: 'not-logged-in' })
    })

    it('marks one of the session user’s notifications as read', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      await dataSource.markNotificationRead('newer')

      const notifications = await dataSource.listNotifications()
      expect(notifications.map((each) => [each.id, each.read])).toEqual([
        ['newer', true],
        ['older', true],
      ])
    })

    it('never marks another user’s notification as read', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      await expect(dataSource.markNotificationRead('for-anna')).rejects.toMatchObject({ code: 'not-found' })

      await dataSource.logInAs('tutor-anna')
      const [forAnna] = await dataSource.listNotifications()
      expect(forAnna).toMatchObject({ id: 'for-anna', read: false })
    })
  })
}
