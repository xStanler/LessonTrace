import type {
  ChangePasswordInput,
  DemoAccount,
  LogInInput,
  OwnAccount,
  SignUpInput,
} from '@/domain/accounts'
import type { LateCancellationRequestView } from '@/domain/cancellation'
import type { CalendarWeek, CalendarWeekQuery } from '@/domain/calendar'
import type { Catalogue } from '@/domain/catalogue'
import type {
  LessonNotesView,
  QuizAnswers,
  QuizResult,
  QuizView,
} from '@/domain/lessonNotes'
import type { LessonSeriesView, LessonView } from '@/domain/lessons'
import type { Notification } from '@/domain/notifications'
import type { ProfileCompleteness } from '@/domain/profileCompleteness'
import type {
  RescheduleAcceptance,
  RescheduleProposalInput,
  RescheduleProposalView,
  RescheduleStartsQuery,
} from '@/domain/reschedule'
import type {
  Certificate,
  OwnReview,
  Review,
  ReviewEligibility,
  ReviewInput,
  TutorProfile,
} from '@/domain/profiles'
import type {
  CounterProposalInput,
  CreateLessonRequestInput,
  LessonRequestApproval,
  LessonRequestView,
  RequestableStartsQuery,
  RequestableStartsWeek,
} from '@/domain/requests'
import type {
  AvailabilityWindowInput,
  CertificateInput,
  OfferingInput,
  OwnTutorProfile,
  TutorProfileDetailsInput,
} from '@/domain/tutorProfileManagement'
import type {
  AvailabilityWindow,
  Offering,
  TutorSearchQuery,
  TutorSearchResult,
  User,
} from '@/domain/tutors'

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
   * The demo personas the log-in page offers (seeded Tutors and Students,
   * then anyone who signed up), in seed order, with their e-mail and, for
   * seeded ones, the shared demo password.
   */
  listDemoAccounts(): Promise<DemoAccount[]>

  /** The logged-in user, or null when nobody is logged in. */
  getSessionUser(): Promise<User | null>

  /**
   * Logs in with e-mail (any case, outer spaces ignored) and password,
   * replacing any current session. Rejects with 'invalid-credentials' for an
   * unknown e-mail and a wrong password alike.
   */
  logIn(input: LogInInput): Promise<User>

  /** The demo shortcut: logs in as a persona without the password. */
  logInAs(userId: string): Promise<User>

  logOut(): Promise<void>

  /**
   * Creates a user with one role and their Recording Consent, and an account
   * with their e-mail and password (only a salted hash is kept), then logs
   * them in. A new Tutor starts with an empty profile. Rejects, checking in
   * this order, with 'name-required', 'email-invalid', 'email-taken' or
   * 'password-too-short'.
   */
  signUp(input: SignUpInput): Promise<User>

  /** The session user's e-mail. */
  getOwnAccount(): Promise<OwnAccount>

  /**
   * Replaces the session user's password. Rejects with
   * 'wrong-current-password' or 'password-too-short'.
   */
  changePassword(input: ChangePasswordInput): Promise<void>

  /**
   * Gives or withdraws the session user's Recording Consent, at any time.
   * It never changes a lesson's price.
   */
  updateRecordingConsent(recordingConsent: boolean): Promise<User>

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

  /** The session tutor's own profile, as they edit it. Tutors only. */
  getOwnTutorProfile(): Promise<OwnTutorProfile>

  /**
   * Sets the session tutor's photo and/or bio; fields left out stay. A photo
   * too large to keep rejects with 'file-too-large'.
   */
  updateTutorProfileDetails(input: TutorProfileDetailsInput): Promise<OwnTutorProfile>

  /**
   * Adds an Offering to the session tutor's profile. Rejects with
   * 'not-in-catalogue', 'offering-needs-level', 'offering-needs-length',
   * 'invalid-lesson-length' or 'hourly-rate-not-positive'.
   */
  createOffering(input: OfferingInput): Promise<Offering>

  /** Replaces one of the session tutor's Offerings, with the same rules. */
  updateOffering(offeringId: string, input: OfferingInput): Promise<Offering>

  deleteOffering(offeringId: string): Promise<void>

  /**
   * Adds a Certificate to the session tutor's profile. Rejects with
   * 'certificate-needs-name', 'certificate-needs-issuer',
   * 'invalid-certificate-year' (a whole year up to the current one) or
   * 'file-too-large'.
   */
  createCertificate(input: CertificateInput): Promise<Certificate>

  updateCertificate(certificateId: string, input: CertificateInput): Promise<Certificate>

  deleteCertificate(certificateId: string): Promise<void>

  /**
   * Adds a weekly Availability window ("HH:MM", ending after it starts).
   * Rejects with 'invalid-availability-window', or with
   * 'availability-windows-overlap' when it overlaps another window that day
   * (touching is fine).
   */
  createAvailabilityWindow(input: AvailabilityWindowInput): Promise<AvailabilityWindow>

  updateAvailabilityWindow(
    windowId: string,
    input: AvailabilityWindowInput,
  ): Promise<AvailabilityWindow>

  deleteAvailabilityWindow(windowId: string): Promise<void>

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
   * Sends a Lesson Request as the session student: a one-time lesson, or
   * with `series` a weekly Lesson Series whose first lesson follows the same
   * slot, notice, horizon and expiry rules. It starts `pending`, priced
   * per lesson from the Offering, with its expiry stored, and notifies the
   * tutor. Rejects with 'slot-unavailable', 'outside-booking-window',
   * 'invalid-lesson-request' or 'invalid-series-end-date'. Students only.
   */
  createLessonRequest(input: CreateLessonRequestInput): Promise<LessonRequestView>

  /**
   * The session user's Lesson Requests, newest first: those they sent as a
   * student and those they received as a tutor. Pending series requests say
   * which of their dates clash with the tutor's lessons.
   */
  listLessonRequests(): Promise<LessonRequestView[]>

  /**
   * The session student withdraws a pending Lesson Request they sent: it
   * becomes `withdrawn` and the tutor is notified. Rejects with
   * 'lesson-request-not-pending' once the tutor has answered.
   */
  withdrawLessonRequest(requestId: string): Promise<LessonRequestView>

  /**
   * Approves a pending (or counter-declined) Lesson Request the session
   * tutor received, at its original time: it becomes
   * `approved` and its Booking is created: a single `scheduled` Lesson
   * (priced like the request), or a Lesson Series with a lesson on each of
   * its dates except those that clash with the tutor's lessons, which are
   * skipped and reported. Every other pending request competing for the
   * taken time is declined automatically, notifying its student. Rejects
   * with 'slot-unavailable' when the (every) time is taken.
   */
  approveLessonRequest(requestId: string): Promise<LessonRequestApproval>

  /**
   * Declines a pending (or counter-declined) Lesson Request the session
   * tutor received, attaching
   * their optional message, and notifies the student.
   */
  declineLessonRequest(requestId: string, message?: string): Promise<LessonRequestView>

  /**
   * Answers a pending Lesson Request the session tutor received with a
   * Counter-proposal: another start for the same lesson (or series), with an
   * optional message attached. The request becomes `countered` and its
   * expiry is reset so the student has 48 h, capped at 2 days before the
   * proposed lesson. The slot follows the request's grid, notice, horizon
   * and overlap rules but need not fall inside Availability. Notifies the
   * student. Rejects with 'slot-unavailable', 'outside-booking-window' or
   * 'invalid-series-end-date'.
   */
  sendCounterProposal(requestId: string, input: CounterProposalInput): Promise<LessonRequestView>

  /**
   * The session student accepts the Counter-proposal on their request: it
   * is approved and booked at the proposed time (a series follows the
   * proposed weekday and time), competing requests are declined
   * automatically as for approveLessonRequest, and the tutor is notified.
   * Rejects with 'lesson-request-not-countered' when no Counter-proposal is
   * open, or 'slot-unavailable' when the time has been taken since.
   */
  acceptCounterProposal(requestId: string): Promise<LessonRequestApproval>

  /**
   * The session student declines the Counter-proposal on their request: it
   * becomes `counter-declined`, and the tutor, who is notified, approves or
   * declines the original time with approveLessonRequest or
   * declineLessonRequest, within 48 h (capped at 2 days before the lesson).
   * Rejects with 'lesson-request-not-countered'.
   */
  declineCounterProposal(requestId: string): Promise<LessonRequestView>

  // Lessons

  /**
   * The session user's lessons, as the tutor or the student, in time order.
   * Each says whether it will be (or was) recorded. A Lesson Series until
   * cancelled gains its lessons on a rolling basis as their dates come
   * within the booking horizon.
   */
  listLessons(): Promise<LessonView[]>

  // Cancellation

  /**
   * Cancels one of the session user's scheduled lessons, as its tutor or
   * student, before it starts, notifying the other side. More than 2 days
   * before the start it becomes `cancelled`. Inside the 2 days the tutor's
   * cancellation is a Late Cancellation (`late-cancelled`, counted on their
   * Tutor Profile), while the student gets 'late-cancellation-needs-request'
   * and uses requestLateCancellation. Rejects with 'lesson-not-cancellable'
   * once it has started or isn't scheduled. Cancelling one lesson of a
   * Lesson Series leaves the series running.
   */
  cancelLesson(lessonId: string): Promise<LessonView>

  /**
   * The lesson's student asks the tutor to cancel it less than 2 days before
   * it starts, with an optional message, notifying the tutor. Rejects with
   * 'cancellation-not-late' further ahead (just cancel),
   * 'late-cancellation-already-requested' while one is pending,
   * 'lesson-not-cancellable' once it has started, and
   * 'not-allowed-for-role' for the tutor.
   */
  requestLateCancellation(lessonId: string, message?: string): Promise<LateCancellationRequestView>

  /**
   * Late-cancellation requests the session user sent as a student or
   * received as a tutor, newest first. A pending one lapses when its lesson
   * starts, and the lesson stays as it was.
   */
  listLateCancellationRequests(): Promise<LateCancellationRequestView[]>

  /**
   * The lesson's tutor approves a pending late-cancellation request: the
   * lesson becomes `late-cancelled` by the student, which doesn't count
   * towards the tutor's Late Cancellation count. Notifies the student.
   * Rejects with 'late-cancellation-request-not-pending' once answered or
   * lapsed.
   */
  approveLateCancellationRequest(requestId: string): Promise<LateCancellationRequestView>

  /**
   * The lesson's tutor declines a pending late-cancellation request,
   * attaching their optional message: the lesson stays scheduled. Notifies
   * the student.
   */
  declineLateCancellationRequest(
    requestId: string,
    message?: string,
  ): Promise<LateCancellationRequestView>

  /**
   * Cancels a whole active Lesson Series, as its tutor or student: all its
   * lessons that haven't started yet are removed and no more are created.
   * Lessons already held stay. Notifies the other side. Rejects with
   * 'lesson-series-not-active' once it has ended or was cancelled.
   */
  cancelLessonSeries(bookingId: string): Promise<LessonSeriesView>

  /**
   * The lesson's tutor marks it a No-show from 15 minutes after its start
   * (also after it has ended), notifying the student. Only that tutor and
   * student ever see it. Rejects with 'no-show-too-early' before then,
   * 'lesson-not-scheduled' for a cancelled or already marked lesson, and
   * 'not-allowed-for-role' for the student.
   */
  markNoShow(lessonId: string): Promise<LessonView>
  // Reschedule Proposals

  /**
   * The session user, as the tutor or student of a scheduled lesson (or of
   * a Lesson Series with a skipped date), proposes moving it to `start`,
   * with an optional message, and the other side is notified. The new time
   * sits on the 15-minute grid, after now and within the 8-week horizon
   * (no minimum notice), clear of the tutor's other lessons; a student's
   * choice must also be inside the tutor's Availability. Rejects with
   * 'slot-unavailable', 'outside-reschedule-window', 'lesson-not-scheduled'
   * (started or cancelled), 'reschedule-proposal-already-pending' or
   * 'not-found'.
   */
  proposeReschedule(input: RescheduleProposalInput): Promise<RescheduleProposalView>

  /**
   * The starts the session user could propose for `target` on one local
   * date, by the same rules as proposeReschedule, in time order.
   */
  getRescheduleStarts(query: RescheduleStartsQuery): Promise<string[]>

  /**
   * The other side accepts a pending Reschedule Proposal: the lesson moves to
   * the proposed time (a skipped series date becomes a new lesson in that
   * series). Never a Late Cancellation. The proposer is notified. Rejects
   * with 'reschedule-proposal-not-pending' once answered or lapsed,
   * 'slot-unavailable' when the time was taken meanwhile, and
   * 'not-allowed-for-role' for the proposer.
   */
  acceptRescheduleProposal(proposalId: string, message?: string): Promise<RescheduleAcceptance>

  /**
   * The other side declines a pending Reschedule Proposal, with an optional
   * message; the lesson stays as it was and the proposer is notified.
   */
  declineRescheduleProposal(proposalId: string, message?: string): Promise<RescheduleProposalView>

  /**
   * The Reschedule Proposals of the session user's lessons, sent or
   * received, newest first. A pending one reads as `lapsed` once its lesson
   * has started, the proposed time has come, or the lesson was cancelled.
   */
  listRescheduleProposals(): Promise<RescheduleProposalView[]>

  // AI mock

  /**
   * A lesson's Lesson Notes, the same for its tutor and its student, and
   * whether it has a Quiz the student has taken. Only a completed, recorded
   * lesson has them; one without says why (not finished, not recorded, not
   * held, or no notes in the demo). Anyone else gets 'not-found'.
   */
  getLessonNotes(lessonId: string): Promise<LessonNotesView>

  /**
   * A lesson's Quiz for its tutor or student: the multiple-choice questions
   * without their correct answers, and the Quiz Result once the student has
   * taken it. Rejects with 'not-found' when the lesson has no Quiz.
   */
  getQuiz(lessonId: string): Promise<QuizView>

  /**
   * The lesson's student submits one option per question. The answers are
   * graded automatically against the stored correct answers and kept as the
   * Quiz Result the tutor can read. A Quiz is taken once: a second
   * submission rejects with 'quiz-already-taken', and a missing or unknown
   * answer with 'quiz-answers-incomplete'. Students only.
   */
  submitQuizAnswers(lessonId: string, answers: QuizAnswers): Promise<QuizResult>

  /**
   * The Quiz Result for the lesson's tutor or student: each question, the
   * student's answer and whether it was right. Null until the student has
   * taken the Quiz.
   */
  getQuizResult(lessonId: string): Promise<QuizResult | null>
  /**
   * The session user's Lesson Series, as the tutor or the student, by first
   * date: the weekly pattern, the dates skipped because they clashed, and
   * the scheduled lessons still to come.
   */
  listLessonSeries(): Promise<LessonSeriesView[]>

  /**
   * Opens the placeholder lesson room of one of the session user's lessons,
   * as its tutor or student, while it is scheduled (until it ends). Rejects
   * with 'not-found' for anyone else's lesson and 'lesson-not-scheduled' once
   * it has ended or was cancelled.
   */
  enterLessonRoom(lessonId: string): Promise<LessonView>

  // Recording Consent

  /**
   * Whether lessons the session student books with `tutorId` would be
   * recorded: only when both have Recording Consent. Students only; rejects
   * with 'not-found' for an unknown tutor.
   */
  wouldLessonsBeRecorded(tutorId: string): Promise<boolean>

  // Reviews

  /**
   * Whether the session student may review `tutorId`, and their Review of
   * that tutor if they wrote one. Students only; rejects with 'not-found'
   * for an unknown tutor.
   */
  getReviewEligibility(tutorId: string): Promise<ReviewEligibility>

  /**
   * Writes the session student's Review of `tutorId`, or edits it: there is
   * one Review per student and tutor. The tutor's Rating, the average stars,
   * follows at once on the Tutor Profile and in search. Rejects with
   * 'not-eligible-to-review' before the student has a completed Booking with
   * the tutor and 'invalid-review-stars' unless the stars are a whole number
   * from 1 to 5. Students only. Tutors can't reply.
   */
  saveReview(tutorId: string, input: ReviewInput): Promise<Review>

  /**
   * The session student's own Reviews, with each tutor's name, latest edit
   * first. Students only.
   */
  listOwnReviews(): Promise<OwnReview[]>
}
