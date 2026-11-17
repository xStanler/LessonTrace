import type { SeedTutorProfile } from '@/data-source/seed'
import type { ProfileCompleteness, ProfileItem } from '@/domain/profileCompleteness'
import type { User } from '@/domain/tutors'
import { requireRole } from './actor'
import type { MockState } from './store'

/**
 * A tutor's profile is complete with a photo, a bio, at least one Offering
 * and at least one Availability window. Only complete tutors appear in search.
 */
function missingProfileItems(user: User, profile: SeedTutorProfile | undefined): ProfileItem[] {
  const missing: ProfileItem[] = []
  if (!user.photoUrl) missing.push('photo')
  if (!profile || profile.bio.trim() === '') missing.push('bio')
  if (!profile || profile.offerings.length === 0) missing.push('offering')
  if (!profile || profile.availability.length === 0) missing.push('availability')
  return missing
}

export function isProfileComplete(user: User, profile: SeedTutorProfile): boolean {
  return missingProfileItems(user, profile).length === 0
}

/** The session tutor's own profile completeness. Tutors only. */
export function getProfileCompleteness(state: MockState): ProfileCompleteness {
  const tutor = requireRole(state, 'tutor')
  const profile = state.tutorProfiles.find((each) => each.tutorId === tutor.id)
  return { missing: missingProfileItems(tutor, profile) }
}
