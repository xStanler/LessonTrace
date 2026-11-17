import { DomainError } from '@/domain/errors'
import type { Notification } from '@/domain/notifications'
import { requireSessionUser } from './actor'
import type { MockState, MockStore } from './store'

/** The session user's notifications, newest first. */
export function listNotifications(state: MockState): Notification[] {
  const user = requireSessionUser(state)
  return state.notifications
    .filter((each) => each.recipientId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Other users' notifications are reported as not found. */
export function markNotificationRead(store: MockStore, notificationId: string): void {
  const user = requireSessionUser(store.read())
  const target = store
    .read()
    .notifications.find(
      (each) => each.id === notificationId && each.recipientId === user.id,
    )
  if (target === undefined) {
    throw new DomainError('not-found', `No notification ${notificationId}`)
  }
  store.update((state) => ({
    ...state,
    notifications: state.notifications.map((each) =>
      each === target ? { ...each, read: true } : each,
    ),
  }))
}
