import type { LessonView } from './lessons'
import type { LessonRequestMessage } from './requests'

/**
 * How the session user may cancel one of their scheduled lessons right now:
 * `cancel` more than 2 days before it starts (either side); inside the 2
 * days the tutor can `late-cancel` (a Late Cancellation, counted on their
 * Tutor Profile), while the student can only `request-late-cancellation`.
 */
export type CancellationOption = 'cancel' | 'late-cancel' | 'request-late-cancellation'

/**
 * Where a late-cancellation request stands: `pending` until the tutor
 * approves (the lesson becomes `late-cancelled`, not counted against the
 * tutor) or declines (the lesson stays scheduled). A pending one `lapsed`
 * once the lesson started or stopped being scheduled.
 */
export type LateCancellationRequestStatus = 'pending' | 'approved' | 'declined' | 'lapsed'

/** A student's request to cancel a lesson less than 2 days before it starts. */
export interface LateCancellationRequest {
  id: string
  lessonId: string
  studentId: string
  tutorId: string
  /** The student's optional message to the tutor. */
  message: string | null
  /** Messages attached later (e.g. the tutor's note when declining), oldest first. */
  messages: LessonRequestMessage[]
  status: LateCancellationRequestStatus
  /** ISO timestamp. */
  createdAt: string
}

/** A late-cancellation request as either side sees it, with its lesson. */
export interface LateCancellationRequestView extends LateCancellationRequest {
  lesson: LessonView
  /** Whether the session user, as the lesson's tutor, may answer it now. */
  canAnswer: boolean
}
