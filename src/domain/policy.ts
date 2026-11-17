/**
 * The numbers in the booking and cancellation rules (spec). The DataSource
 * applies the rules; the UI imports these values only to quote them in its
 * text, so what it says can't drift from what is enforced.
 */

/** A lesson must be requested at least this many days before it starts. */
export const MINIMUM_NOTICE_DAYS = 3

/** One-time lessons, and the first lesson of a series, start within this many weeks. */
export const BOOKING_HORIZON_WEEKS = 8

/** Cancelling less than this many days before the start is a Late Cancellation. */
export const FREE_CANCELLATION_DAYS = 2

/** A No-show can be marked this many minutes after the lesson's start… */
export const NO_SHOW_AFTER_START_MINUTES = 15

/** …until this many hours after the lesson's end. */
export const NO_SHOW_UNTIL_HOURS_AFTER_END = 24

/** Completed lessons that make a Lesson Series reviewable before it ends. */
export const SERIES_LESSONS_TO_REVIEW = 5
