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
  | 'lesson-request-not-pending'
  | 'not-eligible-to-review'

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
