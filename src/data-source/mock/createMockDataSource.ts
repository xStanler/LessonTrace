import type { DataSource } from '@/data-source/DataSource'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { changePassword, getOwnAccount, signUp, updateRecordingConsent } from './accounts'
import { getTutorCalendarWeek } from './calendar'
import {
  approveLateCancellationRequest,
  cancelLesson,
  cancelLessonSeries,
  declineLateCancellationRequest,
  lapseLateCancellationRequests,
  listLateCancellationRequests,
  markNoShow,
  requestLateCancellation,
} from './cancellation'
import { CATALOGUE } from './catalogue'
import { getLessonNotes, getQuiz, getQuizResult, submitQuizAnswers } from './lessonNotes'
import { enterLessonRoom } from './lessonRoom'
import { listLessonSeries, topUpLessonSeries } from './lessonSeries'
import { listLessons } from './lessons'
import { listNotifications, markNotificationRead } from './notifications'
import { getTutorProfile } from './profile'
import { getProfileCompleteness } from './profileCompleteness'
import { wouldLessonsBeRecorded } from './recording'
import {
  acceptCounterProposal,
  approveLessonRequest,
  createLessonRequest,
  declineCounterProposal,
  declineLessonRequest,
  expireLessonRequests,
  getRequestableStarts,
  listLessonRequests,
  sendCounterProposal,
  withdrawLessonRequest,
} from './requests'
import {
  acceptRescheduleProposal,
  declineRescheduleProposal,
  getRescheduleStarts,
  lapseRescheduleProposals,
  listRescheduleProposals,
  proposeReschedule,
} from './reschedule'
import { getReviewEligibility, listOwnReviews, saveReview } from './reviews'
import { searchTutors } from './search'
import { getSessionUser, listDemoAccounts, logIn, logInAs, logOut } from './session'
import { createMockStore } from './store'
import {
  createAvailabilityWindow,
  createCertificate,
  createOffering,
  deleteAvailabilityWindow,
  deleteCertificate,
  deleteOffering,
  getOwnTutorProfile,
  updateAvailabilityWindow,
  updateCertificate,
  updateOffering,
  updateTutorProfileDetails,
} from './tutorProfile'

/**
 * The local mock DataSource (ADR 0001): an in-memory store with pluggable
 * persistence and an injected clock. All business rules live in this folder,
 * one module per area.
 */
export const createMockDataSource: DataSourceFactory = ({
  persistence,
  clock,
  seed,
}) => {
  const store = createMockStore(persistence, clock, seed)

  /**
   * Brings time-based data up to the clock before any rule runs: Lesson
   * Requests past their expiry expire, series until cancelled gain the
   * lessons that have come within the horizon, and pending late-cancellation
   * requests and Reschedule Proposals whose time has come lapse.
   */
  function catchUpWithClock() {
    const state = store.read()
    const now = clock.now()
    const caughtUp = [
      expireLessonRequests,
      topUpLessonSeries,
      lapseLateCancellationRequests,
      lapseRescheduleProposals,
    ].reduce((current, catchUp) => catchUp(current, now), state)
    if (caughtUp !== state) store.update(() => caughtUp)
  }

  /** Runs a rule, turning a thrown DomainError into a rejected Promise. */
  function run<T>(operation: () => T): Promise<T> {
    return new Promise((resolve) => {
      catchUpWithClock()
      resolve(structuredClone(operation()))
    })
  }

  /** The same for rules that wait on something, such as hashing a password. */
  async function runAsync<T>(operation: () => Promise<T>): Promise<T> {
    catchUpWithClock()
    return structuredClone(await operation())
  }

  const dataSource: DataSource = {
    getCatalogue: () => run(() => CATALOGUE),
    searchTutors: (query) => run(() => searchTutors(store.read(), query)),
    getTutorProfile: (tutorId) => run(() => getTutorProfile(store.read(), tutorId)),
    getTutorCalendarWeek: (query) =>
      run(() => getTutorCalendarWeek(store.read(), clock.now(), query)),

    listDemoAccounts: () => run(() => listDemoAccounts(store.read())),
    getSessionUser: () => run(() => getSessionUser(store.read())),
    logIn: (input) => runAsync(() => logIn(store, input)),
    logInAs: (userId) => run(() => logInAs(store, userId)),
    logOut: () => run(() => {
      logOut(store)
    }),
    signUp: (input) => runAsync(() => signUp(store, clock.now(), input)),
    getOwnAccount: () => run(() => getOwnAccount(store.read())),
    changePassword: (input) => runAsync(() => changePassword(store, input)),
    updateRecordingConsent: (recordingConsent) =>
      run(() => updateRecordingConsent(store, clock.now(), recordingConsent)),
    resetDemoData: () => run(() => {
      store.reset()
    }),

    listNotifications: () => run(() => listNotifications(store.read())),
    markNotificationRead: (notificationId) => run(() => {
      markNotificationRead(store, notificationId)
    }),

    getProfileCompleteness: () => run(() => getProfileCompleteness(store.read())),
    getOwnTutorProfile: () => run(() => getOwnTutorProfile(store.read())),
    updateTutorProfileDetails: (input) => run(() => updateTutorProfileDetails(store, input)),
    createOffering: (input) => run(() => createOffering(store, input)),
    updateOffering: (offeringId, input) => run(() => updateOffering(store, offeringId, input)),
    deleteOffering: (offeringId) => run(() => {
      deleteOffering(store, offeringId)
    }),
    createCertificate: (input) => run(() => createCertificate(store, clock.now(), input)),
    updateCertificate: (certificateId, input) =>
      run(() => updateCertificate(store, clock.now(), certificateId, input)),
    deleteCertificate: (certificateId) => run(() => {
      deleteCertificate(store, certificateId)
    }),
    createAvailabilityWindow: (input) => run(() => createAvailabilityWindow(store, input)),
    updateAvailabilityWindow: (windowId, input) =>
      run(() => updateAvailabilityWindow(store, windowId, input)),
    deleteAvailabilityWindow: (windowId) => run(() => {
      deleteAvailabilityWindow(store, windowId)
    }),

    getRequestableStarts: (query) =>
      run(() => getRequestableStarts(store.read(), clock.now(), query)),
    createLessonRequest: (input) =>
      run(() => createLessonRequest(store, clock.now(), input)),
    listLessonRequests: () => run(() => listLessonRequests(store.read(), clock.now())),
    withdrawLessonRequest: (requestId) =>
      run(() => withdrawLessonRequest(store, clock.now(), requestId)),
    approveLessonRequest: (requestId) =>
      run(() => approveLessonRequest(store, clock.now(), requestId)),
    declineLessonRequest: (requestId, message) =>
      run(() => declineLessonRequest(store, clock.now(), requestId, message)),
    sendCounterProposal: (requestId, input) =>
      run(() => sendCounterProposal(store, clock.now(), requestId, input)),
    acceptCounterProposal: (requestId) =>
      run(() => acceptCounterProposal(store, clock.now(), requestId)),
    declineCounterProposal: (requestId) =>
      run(() => declineCounterProposal(store, clock.now(), requestId)),

    listLessons: () => run(() => listLessons(store.read(), clock.now())),
    listLessonSeries: () => run(() => listLessonSeries(store.read(), clock.now())),
    cancelLesson: (lessonId) => run(() => cancelLesson(store, clock.now(), lessonId)),
    requestLateCancellation: (lessonId, message) =>
      run(() => requestLateCancellation(store, clock.now(), lessonId, message)),
    listLateCancellationRequests: () =>
      run(() => listLateCancellationRequests(store.read(), clock.now())),
    approveLateCancellationRequest: (requestId) =>
      run(() => approveLateCancellationRequest(store, clock.now(), requestId)),
    declineLateCancellationRequest: (requestId, message) =>
      run(() => declineLateCancellationRequest(store, clock.now(), requestId, message)),
    cancelLessonSeries: (bookingId) =>
      run(() => cancelLessonSeries(store, clock.now(), bookingId)),
    markNoShow: (lessonId) => run(() => markNoShow(store, clock.now(), lessonId)),

    proposeReschedule: (input) => run(() => proposeReschedule(store, clock.now(), input)),
    getRescheduleStarts: (query) =>
      run(() => getRescheduleStarts(store.read(), clock.now(), query)),
    acceptRescheduleProposal: (proposalId, message) =>
      run(() => acceptRescheduleProposal(store, clock.now(), proposalId, message)),
    declineRescheduleProposal: (proposalId, message) =>
      run(() => declineRescheduleProposal(store, clock.now(), proposalId, message)),
    listRescheduleProposals: () =>
      run(() => listRescheduleProposals(store.read(), clock.now())),

    getLessonNotes: (lessonId) => run(() => getLessonNotes(store.read(), clock.now(), lessonId)),
    getQuiz: (lessonId) => run(() => getQuiz(store.read(), clock.now(), lessonId)),
    submitQuizAnswers: (lessonId, answers) =>
      run(() => submitQuizAnswers(store, clock.now(), lessonId, answers)),
    getQuizResult: (lessonId) => run(() => getQuizResult(store.read(), lessonId)),
    enterLessonRoom: (lessonId) =>
      run(() => enterLessonRoom(store.read(), clock.now(), lessonId)),

    wouldLessonsBeRecorded: (tutorId) => run(() => wouldLessonsBeRecorded(store.read(), tutorId)),

    getReviewEligibility: (tutorId) =>
      run(() => getReviewEligibility(store.read(), clock.now(), tutorId)),
    saveReview: (tutorId, input) => run(() => saveReview(store, clock.now(), tutorId, input)),
    listOwnReviews: () => run(() => listOwnReviews(store.read())),
  }
  return dataSource
}
