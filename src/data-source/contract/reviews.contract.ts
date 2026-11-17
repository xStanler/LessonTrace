import { describe, expect, it } from 'vitest'
import { lesson, review, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

type DataSource = ReturnType<ContractSetUp>['dataSource']

// The contract's default now, 2026-03-02T09:00Z, is Monday 10:00 in Warsaw.

/** Monday 23 February, 17:00 Warsaw: a week ago. */
const LAST_WEEK = '2026-02-23T16:00:00.000Z'
/** Monday 9 March, 17:00 Warsaw: a week ahead. */
const NEXT_WEEK = '2026-03-09T16:00:00.000Z'
const DAY = 24 * 60 * 60_000

const parts = {
  tutors: [tutor({ id: 'tutor-anna', name: 'Anna Kowalska' }), tutor({ id: 'tutor-other' })],
  students: [
    student({ id: 'student-julia', name: 'Julia Zielińska' }),
    student({ id: 'student-kacper', name: 'Kacper Szymański' }),
  ],
}

/** Julia had one lesson with Anna last week. */
const afterOneLesson = seedWith({
  ...parts,
  lessons: [lesson({ id: 'past', tutorId: 'tutor-anna', studentId: 'student-julia', start: LAST_WEEK })],
})

export function describeReviewsContract(setUp: ContractSetUp) {
  describe('Reviews: eligibility for a single lesson', () => {
    it('after a completed single lesson the student may review the tutor, and the Review shows on the Tutor Profile', async () => {
      const { dataSource } = setUp({ seed: afterOneLesson })
      await dataSource.logInAs('student-julia')
      expect(await dataSource.getReviewEligibility('tutor-anna')).toEqual({ eligible: true, review: null })

      const saved = await dataSource.saveReview('tutor-anna', { stars: 4, text: 'Bardzo cierpliwa.' })

      expect(saved).toMatchObject({
        tutorId: 'tutor-anna',
        studentId: 'student-julia',
        stars: 4,
        text: 'Bardzo cierpliwa.',
        createdAt: '2026-03-02T09:00:00.000Z',
        updatedAt: '2026-03-02T09:00:00.000Z',
      })
      const profile = await dataSource.getTutorProfile('tutor-anna')
      expect(profile.reviews).toEqual([
        { id: saved.id, authorName: 'Julia Zielińska', stars: 4, text: 'Bardzo cierpliwa.', updatedAt: '2026-03-02T09:00:00.000Z' },
      ])
      expect(profile.rating).toBe(4)
    })

    it('before any lesson with the tutor has been completed the student isn’t eligible, and their Review is refused', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          ...parts,
          lessons: [
            lesson({ id: 'upcoming', tutorId: 'tutor-anna', studentId: 'student-julia', start: NEXT_WEEK }),
            lesson({ id: 'with-someone-else', tutorId: 'tutor-other', studentId: 'student-julia', start: LAST_WEEK }),
            lesson({ id: 'kacpers', tutorId: 'tutor-anna', studentId: 'student-kacper', start: LAST_WEEK }),
          ],
        }),
      })
      await dataSource.logInAs('student-julia')

      expect(await dataSource.getReviewEligibility('tutor-anna')).toEqual({ eligible: false, review: null })
      await expect(dataSource.saveReview('tutor-anna', { stars: 5 })).rejects.toMatchObject({ code: 'not-eligible-to-review' })
      expect((await dataSource.getTutorProfile('tutor-anna')).reviews).toEqual([])
    })

    it('the student becomes eligible once the lesson’s end has passed', async () => {
      const { dataSource, clock } = setUp({
        seed: seedWith({
          ...parts,
          lessons: [lesson({ id: 'upcoming', tutorId: 'tutor-anna', studentId: 'student-julia', start: NEXT_WEEK })],
        }),
      })
      await dataSource.logInAs('student-julia')

      clock.set('2026-03-09T16:59:00.000Z')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(false)
      clock.set('2026-03-09T17:00:00.000Z')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(true)
    })

    it('a cancelled, late-cancelled or No-show lesson doesn’t make the student eligible', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          ...parts,
          lessons: [
            lesson({ id: 'cancelled', tutorId: 'tutor-anna', studentId: 'student-julia', start: LAST_WEEK, status: 'cancelled', cancelledBy: 'student' }),
            lesson({ id: 'late', tutorId: 'tutor-anna', studentId: 'student-julia', start: '2026-02-24T16:00:00.000Z', status: 'late-cancelled', cancelledBy: 'tutor' }),
            lesson({ id: 'no-show', tutorId: 'tutor-anna', studentId: 'student-julia', start: '2026-02-25T16:00:00.000Z', status: 'no-show' }),
          ],
        }),
      })
      await dataSource.logInAs('student-julia')

      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(false)
    })

    it('a single lesson booked through an approved Lesson Request counts once it is completed', async () => {
      const { dataSource, clock } = setUp({ seed: seedWith(parts) })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.createLessonRequest({
        tutorId: 'tutor-anna',
        offeringId: 'tutor-anna-offering-1',
        levelId: 'liceum',
        length: 60,
        start: NEXT_WEEK,
      })
      await dataSource.logInAs('tutor-anna')
      await dataSource.approveLessonRequest(sent.id)
      await dataSource.logInAs('student-julia')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(false)

      clock.set('2026-03-09T17:00:00.000Z')

      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(true)
    })
  })

  describe('Reviews: eligibility for a Lesson Series', () => {
    // Anna teaches Mondays 16:00–20:00 Warsaw; Julia books 17:00 weekly from
    // 9 March, until cancelled. From 29 March Warsaw is on summer time.
    async function bookSeries(dataSource: DataSource) {
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.createLessonRequest({
        tutorId: 'tutor-anna',
        offeringId: 'tutor-anna-offering-1',
        levelId: 'liceum',
        length: 60,
        start: NEXT_WEEK,
        series: { endDate: null },
      })
      await dataSource.logInAs('tutor-anna')
      const { booking } = await dataSource.approveLessonRequest(sent.id)
      await dataSource.logInAs('student-julia')
      return booking
    }

    it('the student may review after the series’ 5th completed lesson, not before', async () => {
      const { dataSource, clock } = setUp({ seed: seedWith(parts) })
      await bookSeries(dataSource)

      // 9, 16, 23 and 30 March are done; the 5th lesson, 6 April, ends at 18:00 Warsaw.
      clock.set('2026-04-06T15:59:00.000Z')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(false)
      await expect(dataSource.saveReview('tutor-anna', { stars: 5 })).rejects.toMatchObject({ code: 'not-eligible-to-review' })

      clock.set('2026-04-06T16:00:00.000Z')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(true)
      await expect(dataSource.saveReview('tutor-anna', { stars: 5 })).resolves.toMatchObject({ stars: 5 })
    })

    it('a cancelled lesson of the series isn’t one of the 5', async () => {
      const { dataSource, clock } = setUp({ seed: seedWith(parts) })
      await bookSeries(dataSource)
      const first = (await dataSource.listLessons()).at(0)
      if (first === undefined) throw new Error('The series has no lessons')
      await dataSource.cancelLesson(first.id)

      clock.set('2026-04-06T16:00:00.000Z')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(false)
      clock.set('2026-04-13T16:00:00.000Z')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(true)
    })

    it('a series cancelled after at least one completed lesson makes the student eligible', async () => {
      const { dataSource, clock } = setUp({ seed: seedWith(parts) })
      const booking = await bookSeries(dataSource)
      clock.set('2026-03-10T09:00:00.000Z')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(false)

      await dataSource.cancelLessonSeries(booking.id)

      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(true)
    })

    it('a series that reached its end date with fewer than 5 completed lessons makes the student eligible', async () => {
      const { dataSource, clock } = setUp({ seed: seedWith(parts) })
      await dataSource.logInAs('student-julia')
      const sent = await dataSource.createLessonRequest({
        tutorId: 'tutor-anna',
        offeringId: 'tutor-anna-offering-1',
        levelId: 'liceum',
        length: 60,
        start: NEXT_WEEK,
        series: { endDate: '2026-03-16' },
      })
      await dataSource.logInAs('tutor-anna')
      await dataSource.approveLessonRequest(sent.id)
      await dataSource.logInAs('student-julia')

      // The first lesson is done, the second (16 March) hasn't ended yet.
      clock.set('2026-03-16T16:59:00.000Z')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(false)
      clock.set('2026-03-16T17:00:00.000Z')
      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(true)
    })

    it('a series cancelled before any of its lessons was completed doesn’t', async () => {
      const { dataSource, clock } = setUp({ seed: seedWith(parts) })
      const booking = await bookSeries(dataSource)

      await dataSource.cancelLessonSeries(booking.id)
      clock.advanceBy(60 * DAY)

      expect((await dataSource.getReviewEligibility('tutor-anna')).eligible).toBe(false)
      await expect(dataSource.saveReview('tutor-anna', { stars: 1 })).rejects.toMatchObject({ code: 'not-eligible-to-review' })
    })
  })

  describe('Reviews: who may review', () => {
    it('only students review: a tutor is refused, and so is a visitor', async () => {
      const { dataSource } = setUp({ seed: afterOneLesson })
      await dataSource.logInAs('tutor-other')
      await expect(dataSource.getReviewEligibility('tutor-anna')).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await expect(dataSource.saveReview('tutor-anna', { stars: 1 })).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      await dataSource.logOut()
      await expect(dataSource.getReviewEligibility('tutor-anna')).rejects.toMatchObject({ code: 'not-logged-in' })
      await expect(dataSource.saveReview('tutor-anna', { stars: 1 })).rejects.toMatchObject({ code: 'not-logged-in' })
      expect((await dataSource.getTutorProfile('tutor-anna')).reviews).toEqual([])
    })

    it('an unknown tutor can’t be reviewed', async () => {
      const { dataSource } = setUp({ seed: afterOneLesson })
      await dataSource.logInAs('student-julia')
      await expect(dataSource.getReviewEligibility('tutor-nobody')).rejects.toMatchObject({ code: 'not-found' })
      await expect(dataSource.saveReview('tutor-nobody', { stars: 5 })).rejects.toMatchObject({ code: 'not-found' })
    })

    it('a Review has 1 to 5 whole stars', async () => {
      const { dataSource } = setUp({ seed: afterOneLesson })
      await dataSource.logInAs('student-julia')
      for (const stars of [0, 6, 3.5]) {
        await expect(dataSource.saveReview('tutor-anna', { stars })).rejects.toMatchObject({ code: 'invalid-review-stars' })
      }
      expect((await dataSource.getTutorProfile('tutor-anna')).reviews).toEqual([])
      await expect(dataSource.saveReview('tutor-anna', { stars: 1 })).resolves.toMatchObject({ stars: 1 })
      await expect(dataSource.saveReview('tutor-anna', { stars: 5 })).resolves.toMatchObject({ stars: 5 })
    })
  })

  describe('Reviews: one per student and tutor', () => {
    it('a second submission edits the student’s Review instead of adding another', async () => {
      const { dataSource, clock } = setUp({ seed: afterOneLesson })
      await dataSource.logInAs('student-julia')
      const first = await dataSource.saveReview('tutor-anna', { stars: 3, text: 'Dobrze.' })
      clock.advanceBy(DAY)

      const edited = await dataSource.saveReview('tutor-anna', { stars: 5, text: '   ' })

      expect(edited).toEqual({
        id: first.id,
        tutorId: 'tutor-anna',
        studentId: 'student-julia',
        stars: 5,
        text: null,
        createdAt: '2026-03-02T09:00:00.000Z',
        updatedAt: '2026-03-03T09:00:00.000Z',
      })
      expect(await dataSource.getReviewEligibility('tutor-anna')).toEqual({ eligible: true, review: edited })
      const profile = await dataSource.getTutorProfile('tutor-anna')
      expect(profile.reviews).toEqual([
        { id: first.id, authorName: 'Julia Zielińska', stars: 5, text: null, updatedAt: '2026-03-03T09:00:00.000Z' },
      ])
      expect(profile.rating).toBe(5)
    })

    it('a student with a Review can edit it', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          ...parts,
          reviews: [review({ id: 'julias', tutorId: 'tutor-anna', studentId: 'student-julia', stars: 2 })],
        }),
      })
      await dataSource.logInAs('student-julia')

      expect(await dataSource.getReviewEligibility('tutor-anna')).toMatchObject({ eligible: true, review: { id: 'julias', stars: 2 } })
      await expect(dataSource.saveReview('tutor-anna', { stars: 4 })).resolves.toMatchObject({ id: 'julias', stars: 4 })
    })
  })

  describe('Reviews: the student’s own Reviews', () => {
    it('lists the session student’s Reviews with the tutor’s name, latest edit first, and nobody else’s', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          ...parts,
          reviews: [
            review({ id: 'older', tutorId: 'tutor-anna', studentId: 'student-julia', stars: 4, text: 'Cierpliwa.', updatedAt: '2026-02-10T12:00:00.000Z' }),
            review({ id: 'newer', tutorId: 'tutor-other', studentId: 'student-julia', stars: 2, updatedAt: '2026-02-20T12:00:00.000Z' }),
            review({ id: 'kacpers', tutorId: 'tutor-anna', studentId: 'student-kacper', stars: 5 }),
          ],
        }),
      })
      await dataSource.logInAs('student-julia')

      const own = await dataSource.listOwnReviews()

      expect(own.map((each) => [each.id, each.tutorName, each.stars, each.text])).toEqual([
        ['newer', 'tutor-other', 2, null],
        ['older', 'Anna Kowalska', 4, 'Cierpliwa.'],
      ])
    })

    it('is for students only', async () => {
      const { dataSource } = setUp({ seed: seedWith(parts) })
      await expect(dataSource.listOwnReviews()).rejects.toMatchObject({ code: 'not-logged-in' })
      await dataSource.logInAs('tutor-anna')
      await expect(dataSource.listOwnReviews()).rejects.toMatchObject({ code: 'not-allowed-for-role' })
    })
  })

  describe('Reviews: Rating', () => {
    it('Rating is recalculated as the average stars, on the Tutor Profile and in search', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          ...parts,
          lessons: [
            lesson({ id: 'julias', tutorId: 'tutor-anna', studentId: 'student-julia', start: LAST_WEEK }),
            lesson({ id: 'kacpers', tutorId: 'tutor-anna', studentId: 'student-kacper', start: '2026-02-24T16:00:00.000Z' }),
          ],
          reviews: [review({ tutorId: 'tutor-other', studentId: 'student-julia', stars: 1 })],
        }),
      })
      const annaInSearch = async () =>
        (await dataSource.searchTutors({})).find((each) => each.tutorId === 'tutor-anna')

      await dataSource.logInAs('student-julia')
      await dataSource.saveReview('tutor-anna', { stars: 5 })
      await dataSource.logInAs('student-kacper')
      await dataSource.saveReview('tutor-anna', { stars: 2 })

      expect((await dataSource.getTutorProfile('tutor-anna')).rating).toBe(3.5)
      expect(await annaInSearch()).toMatchObject({ rating: 3.5, reviewCount: 2 })

      await dataSource.saveReview('tutor-anna', { stars: 3 })

      expect((await dataSource.getTutorProfile('tutor-anna')).rating).toBe(4)
      expect(await annaInSearch()).toMatchObject({ rating: 4, reviewCount: 2 })
    })
  })
}
