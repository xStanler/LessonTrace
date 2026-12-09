/**
 * Every way a DataSource operation can refuse a request. The UI maps each code
 * to a Polish message; components never decide the rules themselves.
 */
export type DomainErrorCode =
  | 'not-found'
  | 'not-logged-in'
  | 'not-allowed-for-role'
  | 'slot-unavailable'
  | 'outside-booking-window'
  | 'invalid-lesson-request'
  | 'invalid-series-end-date'
  | 'lesson-request-not-pending'
  | 'lesson-request-not-countered'
  | 'not-eligible-to-review'
  | 'invalid-review-stars'
  | 'lesson-not-scheduled'
  // Cancellation
  | 'lesson-not-cancellable'
  | 'late-cancellation-needs-request'
  | 'cancellation-not-late'
  | 'late-cancellation-already-requested'
  | 'late-cancellation-request-not-pending'
  | 'lesson-series-not-active'
  | 'no-show-too-early'
  | 'no-show-window-closed'
  | 'no-show-after-quiz'
  // Reschedule Proposals
  | 'outside-reschedule-window'
  | 'reschedule-proposal-already-pending'
  | 'reschedule-proposal-not-pending'
  // Accounts
  | 'name-required'
  | 'email-invalid'
  | 'email-taken'
  | 'password-too-short'
  | 'invalid-credentials'
  | 'wrong-current-password'
  // Tutor profile management
  | 'file-too-large'
  | 'not-in-catalogue'
  | 'offering-needs-level'
  | 'offering-needs-length'
  | 'invalid-lesson-length'
  | 'hourly-rate-not-positive'
  | 'certificate-needs-name'
  | 'certificate-needs-issuer'
  | 'invalid-certificate-year'
  | 'invalid-availability-window'
  | 'availability-windows-overlap'
  // AI mock
  | 'quiz-answers-incomplete'
  | 'quiz-already-taken'

export class DomainError extends Error {
  readonly code: DomainErrorCode

  constructor(code: DomainErrorCode, message?: string) {
    super(message ?? code)
    this.name = 'DomainError'
    this.code = code
  }
}

export function isDomainError(error: unknown): error is DomainError {
  return error instanceof DomainError
}
