/**
 * What a Notification is about. Later slices add a type per event (new
 * Lesson Request, approval, decline, Counter-proposal, cancellation…); the UI
 * maps each type to a Polish message.
 */
export type NotificationType =
  | 'welcome'
  | 'lesson-request-received'
  | 'lesson-request-approved'
  | 'lesson-request-declined'
  | 'lesson-request-auto-declined'
  | 'lesson-cancelled'
  | 'lesson-late-cancelled'
  | 'late-cancellation-requested'
  | 'late-cancellation-approved'
  | 'late-cancellation-declined'
  | 'late-cancellation-lapsed'
  | 'lesson-series-cancelled'
  | 'lesson-marked-no-show'
  | 'lesson-request-withdrawn'
  | 'lesson-request-expired'
  | 'counter-proposal-received'
  | 'counter-proposal-accepted'
  | 'counter-proposal-declined'
  | 'reschedule-proposed'
  | 'reschedule-accepted'
  | 'reschedule-declined'
  | 'reschedule-lapsed'

/** An in-app notification for one user, created by the DataSource. */
export interface Notification {
  id: string
  recipientId: string
  type: NotificationType
  /** The Lesson Request it is about, if any. */
  lessonRequestId?: string
  /** The Lesson it is about, if any. */
  lessonId?: string
  /** The Booking (e.g. a Lesson Series) it is about, if any. */
  bookingId?: string
  /** The late-cancellation request it is about, if any. */
  lateCancellationRequestId?: string
  /** The Reschedule Proposal it is about, if any. */
  rescheduleProposalId?: string
  /** ISO timestamp. */
  createdAt: string
  read: boolean
}
