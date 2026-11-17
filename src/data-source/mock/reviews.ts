import type { Review } from '@/domain/profiles'
import type { MockState } from './store'

/** A tutor's Reviews, newest edit first. */
export function reviewsOf(state: MockState, tutorId: string): Review[] {
  return state.reviews
    .filter((each) => each.tutorId === tutorId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** Rating: the average Review stars, or null without Reviews. */
export function ratingOf(state: MockState, tutorId: string): number | null {
  const stars = state.reviews
    .filter((each) => each.tutorId === tutorId)
    .map((each) => each.stars)
  if (stars.length === 0) return null
  return stars.reduce((sum, each) => sum + each, 0) / stars.length
}
