import { createContext, use } from 'react'
import type { LogInInput, SignUpInput } from '@/domain/accounts'
import type { User } from '@/domain/tutors'

/**
 * The current user ("session"), held in React context (spec). The DataSource
 * remembers who is logged in; this mirrors it for the UI.
 */
export interface SessionState {
  /** The logged-in user, null for a visitor, or undefined while loading. */
  user: User | null | undefined
  /** Logs in with e-mail and password. */
  logIn: (input: LogInInput) => Promise<User>
  /** The demo shortcut: logs in as a persona without the password. */
  logInAs: (userId: string) => Promise<User>
  logOut: () => Promise<void>
  /** Creates an account; the new user is logged in. */
  signUp: (input: SignUpInput) => Promise<User>
  /** Re-reads the session user after their details changed (photo, consent). */
  refreshUser: () => Promise<void>
  /** Restores the demo data and logs out. The theme is left alone. */
  resetDemoData: () => Promise<void>
  /** Changes on every reset, so pages can re-read their data. */
  dataGeneration: number
}

export const SessionContext = createContext<SessionState | null>(null)

export function useSession(): SessionState {
  const session = use(SessionContext)
  if (session === null) throw new Error('useSession must be used inside the App')
  return session
}