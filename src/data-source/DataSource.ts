import type { CalendarWeek, CalendarWeekQuery } from '@/domain/calendar'
import type { Catalogue } from '@/domain/catalogue'
import type { TutorProfile } from '@/domain/profiles'
import type { TutorSearchQuery, TutorSearchResult } from '@/domain/tutors'

/**
 * The single seam between the UI and LessonTrace's data and business rules
 * (ADR 0001). Every operation is asynchronous so a network-backed
 * implementation can replace the local mock without touching the UI.
 * Rule violations reject with a DomainError.
 */
export interface DataSource {
  // Catalogue

  /** The curated Subjects and the fixed list of Levels. */
  getCatalogue(): Promise<Catalogue>

  // Search

  /**
   * Complete tutors with an Offering matching every filter, sorted by the
   * matching Offering's hourly rate (cheapest first unless asked otherwise).
   */
  searchTutors(query: TutorSearchQuery): Promise<TutorSearchResult[]>

  /**
   * The public Tutor Profile: Offerings, Certificates, Reviews, Rating and
   * Late Cancellation count. Rejects with 'not-found' for an unknown tutor.
   */
  getTutorProfile(tutorId: string): Promise<TutorProfile>

  /**
   * One week of the tutor's calendar: free time inside Availability windows
   * and booked lessons, without saying who booked. Weeks page from the
   * current one up to 8 weeks ahead; others reject with
   * 'outside-booking-window'.
   */
  getTutorCalendarWeek(query: CalendarWeekQuery): Promise<CalendarWeek>
}
