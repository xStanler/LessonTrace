import type { CalendarWeek, CalendarWeekQuery } from '@/domain/calendar'
import type { Catalogue } from '@/domain/catalogue'
import type { Notification } from '@/domain/notifications'
import type { ProfileCompleteness } from '@/domain/profileCompleteness'
import type { TutorProfile } from '@/domain/profiles'
import type { TutorSearchQuery, TutorSearchResult, User } from '@/domain/tutors'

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

  // Session/accounts

  /**
   * The demo personas the "log in as…" picker offers (seeded Tutors and
   * Students), in seed order.
   */
  listDemoUsers(): Promise<User[]>

  /** The logged-in user, or null when nobody is logged in. */
  getSessionUser(): Promise<User | null>

  /** Logs in as a demo user, replacing any current session. */
  logInAs(userId: string): Promise<User>

  logOut(): Promise<void>

  /**
   * Restores the demo data to a freshly generated seed (dates relative to
   * now) and logs out. Display preferences such as the theme are not demo
   * data and stay as they are.
   */
  resetDemoData(): Promise<void>

  // Notifications

  /** The session user's notifications, newest first. */
  listNotifications(): Promise<Notification[]>

  /** Marks one of the session user's notifications as read. */
  markNotificationRead(notificationId: string): Promise<void>

  // Tutor profile management

  /** Which items the session tutor's profile still misses. Tutors only. */
  getProfileCompleteness(): Promise<ProfileCompleteness>
}
