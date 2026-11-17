import { describe, expect, it } from 'vitest'
import type { TutorSearchQuery } from '@/domain/tutors'
import {
  offering,
  PLACEHOLDER_PHOTO,
  review,
  seedWith,
  student,
  tutor,
  type TutorFixture,
} from './fixtures'
import type { ContractSetUp } from './harness'

export function describeSearchContract(setUp: ContractSetUp) {
  async function tutorIdsFound(
    tutors: TutorFixture[],
    query: TutorSearchQuery,
  ) {
    const { dataSource } = setUp({ seed: seedWith({ tutors: tutors.map(tutor) }) })
    const results = await dataSource.searchTutors(query)
    return results.map((result) => result.tutorId)
  }

  describe('search', () => {
    it('lists a complete tutor with photo, name, Subjects and price', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [
            tutor({
              id: 'tutor-anna',
              name: 'Anna Kowalska',
              offerings: [
                offering({ subjectId: 'fizyka', hourlyRate: 120 }),
                offering({ subjectId: 'matematyka', hourlyRate: 90 }),
              ],
            }),
          ],
        }),
      })

      const results = await dataSource.searchTutors({})

      expect(results).toEqual([
        {
          tutorId: 'tutor-anna',
          name: 'Anna Kowalska',
          photoUrl: PLACEHOLDER_PHOTO,
          subjects: [
            { id: 'matematyka', name: 'Matematyka' },
            { id: 'fizyka', name: 'Fizyka' },
          ],
          hourlyRate: 90,
          hourlyRateIsFrom: true,
          rating: null,
          reviewCount: 0,
        },
      ])
    })

    it('filters by Subject', async () => {
      const found = await tutorIdsFound(
        [
          { id: 'maths', offerings: [offering({ subjectId: 'matematyka' })] },
          { id: 'english', offerings: [offering({ subjectId: 'angielski' })] },
        ],
        { subjectId: 'angielski' },
      )

      expect(found).toEqual(['english'])
    })

    it('filters by Level, matching any of an Offering’s Levels', async () => {
      const found = await tutorIdsFound(
        [
          { id: 'school', offerings: [offering({ levelIds: ['szkola-podstawowa', 'e8'] })] },
          { id: 'exam', offerings: [offering({ levelIds: ['liceum', 'matura'] })] },
        ],
        { levelId: 'matura' },
      )

      expect(found).toEqual(['exam'])
    })

    it('filters by price range, inclusive at both ends', async () => {
      const found = await tutorIdsFound(
        [
          { id: 'cheap', offerings: [offering({ hourlyRate: 60 })] },
          { id: 'low-edge', offerings: [offering({ hourlyRate: 80 })] },
          { id: 'high-edge', offerings: [offering({ hourlyRate: 120 })] },
          { id: 'premium', offerings: [offering({ hourlyRate: 200 })] },
        ],
        { minHourlyRate: 80, maxHourlyRate: 120 },
      )

      expect(found).toEqual(['low-edge', 'high-edge'])
    })

    it('applies the price range to the Offering matching the Subject and Level, not to other Offerings', async () => {
      const tutors: TutorFixture[] = [
        {
          id: 'maths-tutor',
          offerings: [
            offering({ subjectId: 'matematyka', levelIds: ['liceum'], hourlyRate: 80 }),
            offering({ subjectId: 'matematyka', levelIds: ['studia'], hourlyRate: 150 }),
            offering({ subjectId: 'fizyka', levelIds: ['studia'], hourlyRate: 70 }),
          ],
        },
      ]

      expect(
        await tutorIdsFound(tutors, { subjectId: 'matematyka', levelId: 'liceum', maxHourlyRate: 100 }),
      ).toEqual(['maths-tutor'])
      expect(
        await tutorIdsFound(tutors, { subjectId: 'matematyka', levelId: 'studia', maxHourlyRate: 100 }),
      ).toEqual([])
      expect(
        await tutorIdsFound(tutors, { levelId: 'studia', minHourlyRate: 100 }),
      ).toEqual(['maths-tutor'])
    })

    it('prices a result at the lowest matching hourly rate, as a lower bound unless Subject and Level pin one rate', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [
            tutor({
              id: 'maths-tutor',
              offerings: [
                offering({ subjectId: 'matematyka', levelIds: ['liceum'], hourlyRate: 80 }),
                offering({ subjectId: 'matematyka', levelIds: ['matura', 'studia'], hourlyRate: 130 }),
              ],
            }),
          ],
        }),
      })

      const priceFor = async (query: TutorSearchQuery) => {
        const results = await dataSource.searchTutors(query)
        return results.map((result) => ({ rate: result.hourlyRate, from: result.hourlyRateIsFrom }))
      }

      expect(await priceFor({})).toEqual([{ rate: 80, from: true }])
      expect(await priceFor({ subjectId: 'matematyka' })).toEqual([{ rate: 80, from: true }])
      expect(await priceFor({ levelId: 'studia' })).toEqual([{ rate: 130, from: true }])
      expect(await priceFor({ subjectId: 'matematyka', levelId: 'matura' })).toEqual([{ rate: 130, from: false }])
      expect(await priceFor({ subjectId: 'matematyka', levelId: 'liceum', minHourlyRate: 100 })).toEqual([])
    })

    it('prices a result as a lower bound when several Offerings match the Subject and Level at different rates', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [
            tutor({
              id: 'two-rates',
              offerings: [
                offering({ subjectId: 'angielski', levelIds: ['matura'], hourlyRate: 90 }),
                offering({ subjectId: 'angielski', levelIds: ['liceum', 'matura'], hourlyRate: 110 }),
              ],
            }),
          ],
        }),
      })

      const [result] = await dataSource.searchTutors({ subjectId: 'angielski', levelId: 'matura' })

      expect(result).toMatchObject({ hourlyRate: 90, hourlyRateIsFrom: true })
    })

    it('sorts by price, cheapest first by default or most expensive first', async () => {
      const tutors: TutorFixture[] = [
        { id: 'mid', offerings: [offering({ hourlyRate: 100 })] },
        { id: 'cheap', offerings: [offering({ hourlyRate: 60 })] },
        { id: 'premium', offerings: [offering({ hourlyRate: 180 })] },
      ]

      expect(await tutorIdsFound(tutors, {})).toEqual(['cheap', 'mid', 'premium'])
      expect(await tutorIdsFound(tutors, { sort: 'price-asc' })).toEqual(['cheap', 'mid', 'premium'])
      expect(await tutorIdsFound(tutors, { sort: 'price-desc' })).toEqual(['premium', 'mid', 'cheap'])
    })

    it('sorts by the matching Offering’s rate, not the tutor’s cheapest overall', async () => {
      const tutors: TutorFixture[] = [
        {
          id: 'cheap-at-school-only',
          offerings: [
            offering({ levelIds: ['szkola-podstawowa'], hourlyRate: 50 }),
            offering({ levelIds: ['studia'], hourlyRate: 160 }),
          ],
        },
        { id: 'flat-rate', offerings: [offering({ levelIds: ['studia'], hourlyRate: 110 })] },
      ]

      expect(await tutorIdsFound(tutors, { levelId: 'studia' })).toEqual([
        'flat-rate',
        'cheap-at-school-only',
      ])
    })

    it('shows each result’s Rating and number of Reviews', async () => {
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

      const [result] = await dataSource.searchTutors({})

      expect(result).toMatchObject({ rating: 4.5, reviewCount: 2 })
    })

    it('sorts by Rating, best first, with tutors without Reviews last', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [
            tutor({ id: 'unreviewed', offerings: [offering({ hourlyRate: 50 })] }),
            tutor({ id: 'good', offerings: [offering({ hourlyRate: 90 })] }),
            tutor({ id: 'best', offerings: [offering({ hourlyRate: 200 })] }),
            tutor({ id: 'poor', offerings: [offering({ hourlyRate: 60 })] }),
          ],
          students: [student({ id: 'student-ola' }), student({ id: 'student-kuba' })],
          reviews: [
            review({ tutorId: 'good', studentId: 'student-ola', stars: 4 }),
            review({ tutorId: 'best', studentId: 'student-ola', stars: 5 }),
            review({ tutorId: 'best', studentId: 'student-kuba', stars: 5 }),
            review({ tutorId: 'poor', studentId: 'student-ola', stars: 2 }),
          ],
        }),
      })

      const results = await dataSource.searchTutors({ sort: 'rating-desc' })

      expect(results.map((result) => result.tutorId)).toEqual(['best', 'good', 'poor', 'unreviewed'])
    })

    describe('profile completeness', () => {
      it.each<[string, Partial<TutorFixture>]>([
        ['a photo', { photoUrl: null }],
        ['a bio', { bio: '   ' }],
        ['an Offering', { offerings: [] }],
        ['an Availability window', { availability: [] }],
      ])('never lists a tutor without %s', async (_missing, gap) => {
        const found = await tutorIdsFound(
          [{ id: 'complete' }, { id: 'incomplete', ...gap }],
          {},
        )

        expect(found).toEqual(['complete'])
      })
    })

    it('ignores the approved flag while vetting is switched off', async () => {
      const found = await tutorIdsFound(
        [
          { id: 'approved', approved: true, offerings: [offering({ hourlyRate: 90 })] },
          { id: 'not-approved', approved: false, offerings: [offering({ hourlyRate: 95 })] },
        ],
        {},
      )

      expect(found).toEqual(['approved', 'not-approved'])
    })

    it('finds nothing when no tutor matches', async () => {
      const found = await tutorIdsFound([{ id: 'maths' }], { subjectId: 'chemia' })

      expect(found).toEqual([])
    })
  })
}
