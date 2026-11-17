import type { CalendarWeek, CalendarWeekQuery } from '@/domain/calendar'
import type { Catalogue } from '@/domain/catalogue'
import type { LessonView } from '@/domain/lessons'
import type { Notification } from '@/domain/notifications'
import type { ProfileCompleteness } from '@/domain/profileCompleteness'
import type { TutorProfile } from '@/domain/profiles'
import type {
  CreateLessonRequestInput,
  LessonRequestApproval,
  LessonRequestView,
  RequestableStartsQuery,
  RequestableStartsWeek,
} from '@/domain/requests'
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

  // Requests

  /**
   * The start times a one-time Lesson Request of `length` minutes could be
   * sent for in one week: on the 15-minute grid, inside an Availability
   * window, clear of scheduled lessons, at least 3 days and at most 8 weeks
   * ahead. Pending requests never block a start. Weeks page like
   * getTutorCalendarWeek.
   */
  getRequestableStarts(query: RequestableStartsQuery): Promise<RequestableStartsWeek>

  /**
   * Sends a one-time Lesson Request as the session student. It starts
   * `pending`, priced from the Offering, with its expiry stored, and notifies
   * the tutor. Rejects with 'slot-unavailable', 'outside-booking-window' or
   * 'invalid-lesson-request'. Students only.
   */
  createLessonRequest(input: CreateLessonRequestInput): Promise<LessonRequestView>

  /**
   * The session user's Lesson Requests, newest first: those they sent as a
   * student and those they received as a tutor.
   */
  listLessonRequests(): Promise<LessonRequestView[]>

  /**
   * Approves a pending Lesson Request the session tutor received: it becomes
   * `approved`, and a single-lesson Booking with a `scheduled` Lesson (priced
   * like the request) is created.
   */
  approveLessonRequest(requestId: string): Promise<LessonRequestApproval>

  /**
   * Declines a pending Lesson Request the session tutor received, attaching
   * their optional message, and notifies the student.
   */
  declineLessonRequest(requestId: string, message?: string): Promise<LessonRequestView>

  // Lessons

  /**
   * The session user's lessons, as the tutor or the student, in time order.
   */
  listLessons(): Promise<LessonView[]>
}
