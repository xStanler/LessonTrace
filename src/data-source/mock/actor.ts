import { DomainError } from '@/domain/errors'
import type { Role, User } from '@/domain/tutors'
import type { MockState } from './store'

/**
 * Who is acting: every operation that isn't public starts here. Throws
 * `not-logged-in` when nobody is logged in.
 */
export function requireSessionUser(state: MockState): User {
  const user = state.users.find((each) => each.id === state.sessionUserId)
  if (user === undefined) throw new DomainError('not-logged-in')
  return user
}

/**
 * The session user, who must have `role`. Throws `not-allowed-for-role`
 * otherwise.
 */
export function requireRole(state: MockState, role: Role): User {
  const user = requireSessionUser(state)
  if (!user.roles.includes(role)) {
    throw new DomainError('not-allowed-for-role', `Only for the ${role} role`)
  }
  return user
}
