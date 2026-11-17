import type { Level, Subject } from './catalogue'
import type { LessonView } from './lessons'
import type { LessonRequestMessage } from './requests'
import type { LessonLength, Role } from './tutors'

/**
 * What a Reschedule Proposal moves: a scheduled lesson, or a date skipped
 * from a Lesson Series because it clashed, which accepting fills with a new
 * lesson in that series.
 */
export type RescheduleTarget =
  | { kind: 'lesson'; lessonId: string }
  | { kind: 'skipped-series-date'; bookingId: string; skippedStart: string }

/**
 * Where a Reschedule Proposal stands. A pending one `lapses` when the lesson
 * starts (or the proposed time arrives, whichever is first), and the lesson
 * then stays as it was.
 */
export type RescheduleProposalStatus = 'pending' | 'accepted' | 'declined' | 'lapsed'

/**
 * A proposal by the tutor or the student to move a scheduled lesson (or fill
 * a skipped series date) to a new time, which the other side accepts or
 * declines.
 */
export interface RescheduleProposal {
  id: string
  target: RescheduleTarget
  tutorId: string
  studentId: string
  offeringId: string
  levelId: string
  length: LessonLength
  proposedBy: Role
  /** ISO start of the lesson as it stands (or of the skipped date). */
  originalStart: string
  /** ISO start proposed instead. */
  start: string
  /** The proposer's optional message, then the answer's, oldest first. */
  messages: LessonRequestMessage[]
  status: RescheduleProposalStatus
  /** ISO timestamps. */
  createdAt: string
  /** When a pending proposal lapses: the earlier of the two starts. */
  lapsesAt: string
}

/** A Reschedule Proposal as either side sees it, with names resolved. */
export interface RescheduleProposalView extends RescheduleProposal {
  tutorName: string
  studentName: string
  subject: Subject
  level: Level
  /** Whether the session user, as the side it was sent to, may answer it now. */
  canAnswer: boolean
}

export interface RescheduleProposalInput {
  target: RescheduleTarget
  /** ISO timestamp on the 15-minute grid. */
  start: string
  message?: string
}

/** What accepting a Reschedule Proposal did. */
export interface RescheduleAcceptance {
  proposal: RescheduleProposalView
  /** The lesson at its new time (a new lesson for a skipped date). */
  lesson: LessonView
}

export interface RescheduleStartsQuery {
  target: RescheduleTarget
  /** Local "YYYY-MM-DD" date. */
  date: string
}
