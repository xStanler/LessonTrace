import { describe, expect, it } from 'vitest'
import { availabilityWindow, lesson, seedWith, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

// The contract's default now, 2026-03-02T09:00Z, is Monday 10:00 in Warsaw (UTC+1).

export function describeCalendarContract(setUp: ContractSetUp) {
  describe('Availability calendar', () => {
    it('shows the current week, Monday to Sunday, with free time inside each Availability window in Warsaw time', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [
            tutor({
              id: 'tutor-anna',
              availability: [
                availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' }),
                availabilityWindow({ weekday: 3, start: '08:00', end: '10:00' }),
                availabilityWindow({ weekday: 3, start: '18:00', end: '19:30' }),
              ],
            }),
          ],
        }),
      })

      const week = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna' })

      expect(week.weekStart).toBe('2026-03-02')
      expect(week.days.map((day) => [day.date, day.weekday])).toEqual([
        ['2026-03-02', 1],
        ['2026-03-03', 2],
        ['2026-03-04', 3],
        ['2026-03-05', 4],
        ['2026-03-06', 5],
        ['2026-03-07', 6],
        ['2026-03-08', 7],
      ])
      expect(week.days[0]?.slots).toEqual([
        { start: '2026-03-02T15:00:00.000Z', end: '2026-03-02T19:00:00.000Z', status: 'free' },
      ])
      expect(week.days[2]?.slots).toEqual([
        { start: '2026-03-04T07:00:00.000Z', end: '2026-03-04T09:00:00.000Z', status: 'free' },
        { start: '2026-03-04T17:00:00.000Z', end: '2026-03-04T18:30:00.000Z', status: 'free' },
      ])
      expect(week.days[1]?.slots).toEqual([])
    })

    it('shows scheduled lessons as booked, splitting the free time around them, without saying who booked', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [
            tutor({
              id: 'tutor-anna',
              availability: [availabilityWindow({ weekday: 4, start: '16:00', end: '20:00' })],
            }),
          ],
          lessons: [
            // Thursday 17:00–18:00 and 19:00–20:00 Warsaw time.
            lesson({ id: 'l1', tutorId: 'tutor-anna', studentId: 'student-ola', start: '2026-03-05T16:00:00.000Z', length: 60 }),
            lesson({ id: 'l2', tutorId: 'tutor-anna', studentId: 'student-kuba', start: '2026-03-05T18:00:00.000Z', length: 60 }),
          ],
        }),
      })

      const week = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna' })

      expect(week.days[3]?.slots).toEqual([
        { start: '2026-03-05T15:00:00.000Z', end: '2026-03-05T16:00:00.000Z', status: 'free' },
        { start: '2026-03-05T16:00:00.000Z', end: '2026-03-05T17:00:00.000Z', status: 'booked' },
        { start: '2026-03-05T17:00:00.000Z', end: '2026-03-05T18:00:00.000Z', status: 'free' },
        { start: '2026-03-05T18:00:00.000Z', end: '2026-03-05T19:00:00.000Z', status: 'booked' },
      ])
      expect(JSON.stringify(week)).not.toMatch(/student-|l1|l2/)
    })

    it('shows a booked lesson outside the Availability windows too', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [tutor({ id: 'tutor-anna', availability: [availabilityWindow({ weekday: 1 })] })],
          lessons: [lesson({ id: 'l1', tutorId: 'tutor-anna', start: '2026-03-06T08:00:00.000Z', length: 90 })],
        }),
      })

      const week = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna' })

      expect(week.days[4]?.slots).toEqual([
        { start: '2026-03-06T08:00:00.000Z', end: '2026-03-06T09:30:00.000Z', status: 'booked' },
      ])
    })

    it('keeps cancelled and late-cancelled lessons’ time free, and ignores other tutors’ lessons', async () => {
      const { dataSource } = setUp({
        seed: seedWith({
          tutors: [
            tutor({ id: 'tutor-anna', availability: [availabilityWindow({ weekday: 4, start: '16:00', end: '18:00' })] }),
            tutor({ id: 'tutor-other' }),
          ],
          lessons: [
            lesson({ id: 'l1', tutorId: 'tutor-anna', start: '2026-03-05T15:00:00.000Z', status: 'cancelled', cancelledBy: 'student' }),
            lesson({ id: 'l2', tutorId: 'tutor-anna', start: '2026-03-05T16:00:00.000Z', status: 'late-cancelled', cancelledBy: 'tutor' }),
            lesson({ id: 'l3', tutorId: 'tutor-other', start: '2026-03-05T15:00:00.000Z' }),
          ],
        }),
      })

      const week = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna' })

      expect(week.days[3]?.slots).toEqual([
        { start: '2026-03-05T15:00:00.000Z', end: '2026-03-05T17:00:00.000Z', status: 'free' },
      ])
    })

    describe('paging', () => {
      const seed = seedWith({
        tutors: [
          tutor({
            id: 'tutor-anna',
            availability: [availabilityWindow({ weekday: 1, start: '16:00', end: '20:00' })],
          }),
        ],
      })

      it('pages week by week from the current week, with no earlier week', async () => {
        const { dataSource } = setUp({ seed })

        const current = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna' })
        const next = await dataSource.getTutorCalendarWeek({
          tutorId: 'tutor-anna',
          weekStart: current.nextWeekStart ?? '',
        })

        expect(current).toMatchObject({ previousWeekStart: null, nextWeekStart: '2026-03-09' })
        expect(next).toMatchObject({
          weekStart: '2026-03-09',
          previousWeekStart: '2026-03-02',
          nextWeekStart: '2026-03-16',
        })
      })

      it('stops at the week 8 weeks from today', async () => {
        const { dataSource } = setUp({ seed })

        // Today is Monday 2 March; 8 weeks later is Monday 27 April.
        const last = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna', weekStart: '2026-04-27' })

        expect(last).toMatchObject({ previousWeekStart: '2026-04-20', nextWeekStart: null })
      })

      it.each(['2026-02-23', '2026-05-04'])(
        'rejects the week of %s as outside the booking window',
        async (weekStart) => {
          const { dataSource } = setUp({ seed })

          await expect(
            dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna', weekStart }),
          ).rejects.toMatchObject({ code: 'outside-booking-window' })
        },
      )

      it('keeps Availability at the same Warsaw time after the switch to summer time', async () => {
        const { dataSource } = setUp({ seed })

        const week = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna', weekStart: '2026-03-30' })

        expect(week.days[0]?.slots).toEqual([
          { start: '2026-03-30T14:00:00.000Z', end: '2026-03-30T18:00:00.000Z', status: 'free' },
        ])
      })
    })

    it('shows no free time that has already passed, starting on the next 15-minute mark', async () => {
      const { dataSource } = setUp({
        // Monday 10:07 Warsaw time.
        now: '2026-03-02T09:07:00.000Z',
        seed: seedWith({
          tutors: [
            tutor({
              id: 'tutor-anna',
              availability: [
                availabilityWindow({ weekday: 1, start: '08:00', end: '09:00' }),
                availabilityWindow({ weekday: 1, start: '09:30', end: '12:00' }),
              ],
            }),
          ],
        }),
      })

      const week = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-anna' })

      expect(week.days[0]?.slots).toEqual([
        { start: '2026-03-02T09:15:00.000Z', end: '2026-03-02T11:00:00.000Z', status: 'free' },
      ])
    })

    it('rejects an unknown tutor as not found', async () => {
      const { dataSource } = setUp()

      await expect(
        dataSource.getTutorCalendarWeek({ tutorId: 'tutor-nobody' }),
      ).rejects.toMatchObject({ code: 'not-found' })
    })
  })
}
