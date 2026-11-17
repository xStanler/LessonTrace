import { describe, expect, it } from 'vitest'
import {
  certificate,
  lesson,
  offering,
  PLACEHOLDER_PHOTO,
  review,
  seedWith,
  student,
  tutor,
} from './fixtures'
import type { ContractSetUp } from './harness'

export function describeProfileContract(setUp: ContractSetUp) {
  describe('Tutor Profile', () => {
    it('says whether the session user may send the tutor a Lesson Request: students may, visitors log in first, tutors may not', async () => {
      const { dataSource } = setUp({
        seed: seedWith({ tutors: [tutor({ id: 'tutor-anna' }), tutor({ id: 'tutor-other' })], students: [student({ id: 'student-julia' })] }),
      })
      expect((await dataSource.getTutorProfile('tutor-anna')).lessonRequestAccess).toBe('log-in-first')
      await dataSource.logInAs('student-julia')
      expect((await dataSource.getTutorProfile('tutor-anna')).lessonRequestAccess).toBe('allowed')
      await dataSource.logInAs('tutor-other')
      expect((await dataSource.getTutorProfile('tutor-anna')).lessonRequestAccess).toBe('students-only')
    })

    it('shows the tutor’s photo, name, bio and each Offering with its Subject, Levels, hourly rate and allowed lengths', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [
            tutor({
              id: 'tutor-anna',
              name: 'Anna Kowalska',
              bio: 'Matematyczka z pasją.',
              offerings: [
                offering({ subjectId: 'matematyka', levelIds: ['liceum', 'matura'], hourlyRate: 110, lengths: [60, 90] }),
                offering({ subjectId: 'fizyka', levelIds: ['studia'], hourlyRate: 150, lengths: [120] }),
              ],
            }),
          ],
        }),
      })

      const profile = await dataSource.getTutorProfile('tutor-anna')

      expect(profile).toMatchObject({
        tutorId: 'tutor-anna',
        name: 'Anna Kowalska',
        photoUrl: PLACEHOLDER_PHOTO,
        bio: 'Matematyczka z pasją.',
        offerings: [
          {
            id: 'tutor-anna-offering-1',
            subject: { id: 'matematyka', name: 'Matematyka' },
            levels: [
              { id: 'liceum', name: 'Liceum' },
              { id: 'matura', name: 'Matura' },
            ],
            hourlyRate: 110,
            lengths: [60, 90],
          },
          {
            id: 'tutor-anna-offering-2',
            subject: { id: 'fizyka', name: 'Fizyka' },
            levels: [{ id: 'studia', name: 'Studia' }],
            hourlyRate: 150,
            lengths: [120],
          },
        ],
      })
    })

    it('lists the tutor’s Certificates with name, issuer, year and file', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [tutor({ id: 'tutor-kasia' }), tutor({ id: 'tutor-other' })],
          certificates: [
            certificate({
              id: 'cert-cpe',
              tutorId: 'tutor-kasia',
              name: 'Certificate of Proficiency in English',
              issuer: 'Cambridge Assessment English',
              year: 2018,
              fileUrl: 'data:image/svg+xml,cpe',
            }),
            certificate({
              id: 'cert-diploma',
              tutorId: 'tutor-kasia',
              name: 'Dyplom magistra filologii angielskiej',
              issuer: 'Uniwersytet Warszawski',
              year: 2015,
              fileUrl: null,
            }),
            certificate({ id: 'cert-not-hers', tutorId: 'tutor-other' }),
          ],
        }),
      })

      const { certificates } = await dataSource.getTutorProfile('tutor-kasia')

      expect(certificates).toEqual([
        {
          id: 'cert-cpe',
          name: 'Certificate of Proficiency in English',
          issuer: 'Cambridge Assessment English',
          year: 2018,
          fileUrl: 'data:image/svg+xml,cpe',
        },
        {
          id: 'cert-diploma',
          name: 'Dyplom magistra filologii angielskiej',
          issuer: 'Uniwersytet Warszawski',
          year: 2015,
          fileUrl: null,
        },
      ])
    })

    it('shows Reviews newest first with the student’s name, and a Rating equal to the average stars', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [tutor({ id: 'tutor-anna' }), tutor({ id: 'tutor-other' })],
          students: [
            student({ id: 'student-ola', name: 'Ola Nowak' }),
            student({ id: 'student-kuba', name: 'Kuba Lis' }),
            student({ id: 'student-zosia', name: 'Zosia Wrona' }),
          ],
          reviews: [
            review({ id: 'r-ola', tutorId: 'tutor-anna', studentId: 'student-ola', stars: 5, text: 'Świetne lekcje!', updatedAt: '2026-02-10T10:00:00.000Z' }),
            review({ id: 'r-kuba', tutorId: 'tutor-anna', studentId: 'student-kuba', stars: 4, text: null, updatedAt: '2026-02-20T10:00:00.000Z' }),
            review({ id: 'r-zosia', tutorId: 'tutor-anna', studentId: 'student-zosia', stars: 3, text: 'W porządku.', updatedAt: '2026-01-05T10:00:00.000Z' }),
            review({ id: 'r-elsewhere', tutorId: 'tutor-other', studentId: 'student-ola', stars: 1 }),
          ],
        }),
      })

      const { reviews, rating } = await dataSource.getTutorProfile('tutor-anna')

      expect(reviews).toEqual([
        { id: 'r-kuba', authorName: 'Kuba Lis', stars: 4, text: null, updatedAt: '2026-02-20T10:00:00.000Z' },
        { id: 'r-ola', authorName: 'Ola Nowak', stars: 5, text: 'Świetne lekcje!', updatedAt: '2026-02-10T10:00:00.000Z' },
        { id: 'r-zosia', authorName: 'Zosia Wrona', stars: 3, text: 'W porządku.', updatedAt: '2026-01-05T10:00:00.000Z' },
      ])
      expect(rating).toBe(4)
    })

    it('gives a tutor without Reviews no Rating', async () => {
      const { dataSource } = setUp({ seed: seedWith({ tutors: [tutor({ id: 'tutor-new' })] }) })

      const profile = await dataSource.getTutorProfile('tutor-new')

      expect(profile.reviews).toEqual([])
      expect(profile.rating).toBeNull()
    })

    it('averages Rating without rounding', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [tutor({ id: 'tutor-anna' })],
          students: [student({ id: 'student-ola' }), student({ id: 'student-kuba' })],
          reviews: [
            review({ tutorId: 'tutor-anna', studentId: 'student-ola', stars: 5 }),
            review({ tutorId: 'tutor-anna', studentId: 'student-kuba', stars: 4 }),
          ],
        }),
      })

      expect((await dataSource.getTutorProfile('tutor-anna')).rating).toBe(4.5)
    })

    it('counts the tutor’s own Late Cancellations, not approved student late cancellations or ordinary cancellations', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [tutor({ id: 'tutor-anna' }), tutor({ id: 'tutor-other' })],
          lessons: [
            lesson({ id: 'l1', tutorId: 'tutor-anna', start: '2026-02-02T15:00:00.000Z', status: 'late-cancelled', cancelledBy: 'tutor' }),
            lesson({ id: 'l2', tutorId: 'tutor-anna', start: '2026-02-09T15:00:00.000Z', status: 'late-cancelled', cancelledBy: 'tutor' }),
            lesson({ id: 'l3', tutorId: 'tutor-anna', start: '2026-02-16T15:00:00.000Z', status: 'late-cancelled', cancelledBy: 'student' }),
            lesson({ id: 'l4', tutorId: 'tutor-anna', start: '2026-02-23T15:00:00.000Z', status: 'cancelled', cancelledBy: 'tutor' }),
            lesson({ id: 'l5', tutorId: 'tutor-other', start: '2026-02-23T15:00:00.000Z', status: 'late-cancelled', cancelledBy: 'tutor' }),
          ],
        }),
      })

      const profile = await dataSource.getTutorProfile('tutor-anna')

      expect(profile.lateCancellationCount).toBe(2)
    })

    it('rejects an unknown tutor as not found', async () => {
      const { dataSource } = setUp({ seed: seedWith({ tutors: [tutor({ id: 'tutor-anna' })] }) })

      await expect(dataSource.getTutorProfile('tutor-nobody')).rejects.toMatchObject({
        code: 'not-found',
      })
    })
  })
}
