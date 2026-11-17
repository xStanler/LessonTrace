import type { SeedTutorProfile } from '@/data-source/seed'
import type { User } from '@/domain/tutors'

/**
 * A tutor's profile is complete with a photo, a bio, at least one Offering
 * and at least one Availability window. Only complete tutors appear in search.
 */
export function isProfileComplete(user: User, profile: SeedTutorProfile): boolean {
  return (
    Boolean(user.photoUrl) &&
    profile.bio.trim() !== '' &&
    profile.offerings.length > 0 &&
    profile.availability.length > 0
  )
}
