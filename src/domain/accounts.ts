import type { Role } from './tutors'

/** What a visitor gives when signing up (mock: creates a local user). */
export interface SignUpInput {
  name: string
  /** Only one role is chosen at sign-up in v1. */
  role: Role
  recordingConsent: boolean
}
