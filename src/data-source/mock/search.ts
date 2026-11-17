import type { Offering, TutorSearchQuery, TutorSearchResult } from '@/domain/tutors'
import { CATALOGUE } from './catalogue'
import { isProfileComplete } from './profileCompleteness'
import { ratingOf, reviewsOf } from './reviews'
import type { MockState } from './store'

function offeringMatches(offering: Offering, query: TutorSearchQuery): boolean {
  return (
    (query.subjectId === undefined || offering.subjectId === query.subjectId) &&
    (query.levelId === undefined || offering.levelIds.includes(query.levelId)) &&
    (query.minHourlyRate === undefined ||
      offering.hourlyRate >= query.minHourlyRate) &&
    (query.maxHourlyRate === undefined ||
      offering.hourlyRate <= query.maxHourlyRate)
  )
}

/**
 * Complete tutors with at least one Offering matching every filter at once.
 * The approved flag is ignored while vetting is switched off.
 */
export function searchTutors(
  state: MockState,
  query: TutorSearchQuery,
): TutorSearchResult[] {
  const results: TutorSearchResult[] = []

  for (const profile of state.tutorProfiles) {
    const user = state.users.find((candidate) => candidate.id === profile.tutorId)
    if (user?.photoUrl == null || !isProfileComplete(user, profile)) continue

    const matching = profile.offerings.filter((each) =>
      offeringMatches(each, query),
    )
    if (matching.length === 0) continue

    const rates = new Set(matching.map((each) => each.hourlyRate))
    const taughtSubjectIds = new Set(profile.offerings.map((each) => each.subjectId))
    results.push({
      tutorId: user.id,
      name: user.name,
      photoUrl: user.photoUrl,
      subjects: CATALOGUE.subjects.filter((subject) =>
        taughtSubjectIds.has(subject.id),
      ),
      hourlyRate: Math.min(...rates),
      hourlyRateIsFrom:
        query.subjectId === undefined ||
        query.levelId === undefined ||
        rates.size > 1,
      rating: ratingOf(state, user.id),
      reviewCount: reviewsOf(state, user.id).length,
    })
  }

  const byName = (a: TutorSearchResult, b: TutorSearchResult) =>
    a.name.localeCompare(b.name, 'pl')
  if (query.sort === 'rating-desc') {
    // Tutors without Reviews sort last.
    return results.sort(
      (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byName(a, b),
    )
  }
  const direction = query.sort === 'price-desc' ? -1 : 1
  return results.sort(
    (a, b) => direction * (a.hourlyRate - b.hourlyRate) || byName(a, b),
  )
}
