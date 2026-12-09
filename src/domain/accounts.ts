import type { Role, User } from './tutors'

/** The shortest password sign-up and a password change accept. */
export const PASSWORD_MIN_LENGTH = 8

/** What a visitor gives when signing up. */
export interface SignUpInput {
  name: string
  /** Becomes the account's log-in; compared without case or outer spaces. */
  email: string
  /** At least PASSWORD_MIN_LENGTH characters. */
  password: string
  /** Only one role is chosen at sign-up in v1. */
  role: Role
  recordingConsent: boolean
}

export interface LogInInput {
  email: string
  password: string
}

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}

/**
 * A demo persona the log-in page offers, with the details it logs in with.
 * The password is shown only for seeded personas; someone who signed up
 * chose their own, which is never readable again.
 */
export interface DemoAccount {
  user: User
  email: string
  password: string | null
}

/** The session user's own account details, for Settings. */
export interface OwnAccount {
  email: string
}

/** Lower-cased and trimmed, so `Anna@Example.com ` and `anna@example.com` are one account. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** A plain shape check (something@domain.tld); whether the inbox exists is not known. */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email))
}
