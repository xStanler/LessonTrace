import { DomainError } from '@/domain/errors'
import type { Notification, NotificationType } from '@/domain/notifications'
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

/** A new unread Notification for `recipientId`, added to `state`. */
export function withNotification(
  state: MockState,
  notification: { recipientId: string; type: NotificationType; createdAt: string } & Pick<
    Notification,
    | 'lessonRequestId'
    | 'lessonId'
    | 'bookingId'
    | 'lateCancellationRequestId'
    | 'rescheduleProposalId'
  >,
): MockState {
  const taken = new Set(state.notifications.map((each) => each.id))
  let number = state.notifications.length + 1
  while (taken.has(`notification-${String(number)}`)) number += 1
  return {
    ...state,
    notifications: [
      ...state.notifications,
      { id: `notification-${String(number)}`, read: false, ...notification },
    ],
  }
}
