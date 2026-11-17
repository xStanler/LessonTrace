import { describe, expect, it } from 'vitest'
import type { OfferingInput } from '@/domain/tutorProfileManagement'
import { PLACEHOLDER_PHOTO, seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

export function describeTutorProfileManagementContract(setUp: ContractSetUp) {
  const seed = seedWith({
    tutors: [
      tutor({ id: 'tutor-anna', name: 'Anna Kowalska' }),
      tutor({ id: 'tutor-new', name: 'Marek Pietrzak', photoUrl: null, bio: '', offerings: [], availability: [] }),
    ],
    students: [student({ id: 'student-julia' })],
  })

  async function loggedInAs(userId: string) {
    const harness = setUp({ seed })
    await harness.dataSource.logInAs(userId)
    return harness
  }

  const mathsOffering: OfferingInput = {
    subjectId: 'matematyka',
    levelIds: ['liceum', 'matura'],
    hourlyRate: 120,
    lengths: [60, 90],
  }

  describe('tutor profile management', () => {
    describe('own profile', () => {
      it('a Tutor reads their own editable profile', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        expect(await dataSource.getOwnTutorProfile()).toEqual({
          tutorId: 'tutor-anna',
          name: 'Anna Kowalska',
          photoUrl: PLACEHOLDER_PHOTO,
          bio: 'Uczę z pasją.',
          offerings: [
            {
              id: 'tutor-anna-offering-1',
              subjectId: 'matematyka',
              levelIds: ['liceum'],
              hourlyRate: 100,
              lengths: [60],
            },
          ],
          certificates: [],
          availability: [{ id: 'tutor-anna-availability-1', weekday: 1, start: '16:00', end: '20:00' }],
        })
      })

      it('is for Tutors only', async () => {
        const { dataSource } = await loggedInAs('student-julia')

        await expect(dataSource.getOwnTutorProfile()).rejects.toMatchObject({
          code: 'not-allowed-for-role',
        })
        await expect(dataSource.updateTutorProfileDetails({ bio: 'x' })).rejects.toMatchObject({
          code: 'not-allowed-for-role',
        })
        await expect(dataSource.createOffering({ ...mathsOffering, lengths: [60] })).rejects.toMatchObject({
          code: 'not-allowed-for-role',
        })
      })

      it('refuses a visitor who is not logged in', async () => {
        const { dataSource } = setUp({ seed })

        await expect(dataSource.getOwnTutorProfile()).rejects.toMatchObject({ code: 'not-logged-in' })
      })
    })

    describe('photo and bio', () => {
      it('a Tutor sets their photo and bio, shown on the Tutor Profile and kept after a reload', async () => {
        const { dataSource, reload } = await loggedInAs('tutor-new')

        await dataSource.updateTutorProfileDetails({
          photoUrl: 'data:image/png;base64,AAAA',
          bio: '  Fizyk z pasją.  ',
        })

        const profile = await reload().getTutorProfile('tutor-new')
        expect(profile).toMatchObject({ photoUrl: 'data:image/png;base64,AAAA', bio: 'Fizyk z pasją.' })
        expect(await dataSource.getSessionUser()).toMatchObject({ photoUrl: 'data:image/png;base64,AAAA' })
      })

      it('changes only what is given, and a photo can be removed', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await dataSource.updateTutorProfileDetails({ bio: 'Nowy opis.' })
        expect(await dataSource.getOwnTutorProfile()).toMatchObject({
          photoUrl: PLACEHOLDER_PHOTO,
          bio: 'Nowy opis.',
        })

        await dataSource.updateTutorProfileDetails({ photoUrl: null })
        expect(await dataSource.getOwnTutorProfile()).toMatchObject({ photoUrl: null, bio: 'Nowy opis.' })
      })

      it('refuses a photo too large to keep in the demo', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await expect(
          dataSource.updateTutorProfileDetails({ photoUrl: `data:image/png;base64,${'A'.repeat(2_000_000)}` }),
        ).rejects.toMatchObject({ code: 'file-too-large' })
      })
    })

    describe('Offerings', () => {
      it('a Tutor creates an Offering, shown on their Tutor Profile', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        const created = await dataSource.createOffering({ ...mathsOffering, lengths: [90, 60] })

        expect(created).toMatchObject({
          subjectId: 'matematyka',
          levelIds: ['liceum', 'matura'],
          hourlyRate: 120,
          lengths: [60, 90],
        })
        const profile = await dataSource.getTutorProfile('tutor-anna')
        expect(profile.offerings.map((each) => each.id)).toEqual(['tutor-anna-offering-1', created.id])
        expect(profile.offerings[1]).toMatchObject({
          subject: { id: 'matematyka', name: 'Matematyka' },
          levels: [{ id: 'liceum' }, { id: 'matura' }],
          hourlyRate: 120,
          lengths: [60, 90],
        })
      })

      it('several Offerings of one Subject can have different rates per Level', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await dataSource.createOffering({ subjectId: 'matematyka', levelIds: ['studia'], hourlyRate: 160, lengths: [90] })

        const [result] = await dataSource.searchTutors({ subjectId: 'matematyka', levelId: 'studia' })
        expect(result).toMatchObject({ tutorId: 'tutor-anna', hourlyRate: 160 })
      })

      it('a Tutor updates an Offering', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        const updated = await dataSource.updateOffering('tutor-anna-offering-1', {
          subjectId: 'fizyka',
          levelIds: ['studia'],
          hourlyRate: 150,
          lengths: [120],
        })

        expect(updated).toEqual({
          id: 'tutor-anna-offering-1',
          subjectId: 'fizyka',
          levelIds: ['studia'],
          hourlyRate: 150,
          lengths: [120],
        })
        expect((await dataSource.getOwnTutorProfile()).offerings).toEqual([updated])
      })

      it('a Tutor deletes an Offering', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await dataSource.deleteOffering('tutor-anna-offering-1')

        expect((await dataSource.getOwnTutorProfile()).offerings).toEqual([])
      })

      it('refuses an Offering without a Level', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await expect(dataSource.createOffering({ ...mathsOffering, levelIds: [] })).rejects.toMatchObject({
          code: 'offering-needs-level',
        })
      })

      it('refuses an Offering without a lesson length', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await expect(dataSource.createOffering({ ...mathsOffering, lengths: [] })).rejects.toMatchObject({
          code: 'offering-needs-length',
        })
      })

      it('refuses a lesson length other than 45, 60, 90 or 120 minutes', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await expect(
          // @ts-expect-error: 30 is not a lesson length
          dataSource.createOffering({ ...mathsOffering, lengths: [30] }),
        ).rejects.toMatchObject({ code: 'invalid-lesson-length' })
      })

      it('refuses an hourly rate that is not positive', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        for (const hourlyRate of [0, -50, Number.NaN]) {
          await expect(dataSource.createOffering({ ...mathsOffering, hourlyRate })).rejects.toMatchObject({
            code: 'hourly-rate-not-positive',
          })
        }
        await expect(
          dataSource.updateOffering('tutor-anna-offering-1', { ...mathsOffering, hourlyRate: 0 }),
        ).rejects.toMatchObject({ code: 'hourly-rate-not-positive' })
        expect((await dataSource.getOwnTutorProfile()).offerings[0]).toMatchObject({ hourlyRate: 100 })
      })

      it('refuses a Subject or Level outside the catalogue', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await expect(dataSource.createOffering({ ...mathsOffering, subjectId: 'astrologia' })).rejects.toMatchObject({
          code: 'not-in-catalogue',
        })
        await expect(dataSource.createOffering({ ...mathsOffering, levelIds: ['przedszkole'] })).rejects.toMatchObject({
          code: 'not-in-catalogue',
        })
      })

      it("cannot change or delete another tutor's Offering", async () => {
        const { dataSource } = await loggedInAs('tutor-new')

        await expect(dataSource.updateOffering('tutor-anna-offering-1', { ...mathsOffering })).rejects.toMatchObject({
          code: 'not-found',
        })
        await expect(dataSource.deleteOffering('tutor-anna-offering-1')).rejects.toMatchObject({ code: 'not-found' })
      })
    })

    describe('profile completeness while editing', () => {
      it('reports the missing items as a new tutor fills them in, and the tutor appears in search once complete', async () => {
        const { dataSource } = await loggedInAs('tutor-new')
        const inSearch = async () =>
          (await dataSource.searchTutors({ subjectId: 'fizyka' })).map((each) => each.tutorId)

        await dataSource.updateTutorProfileDetails({ bio: 'Fizyk z pasją.' })
        expect(await dataSource.getProfileCompleteness()).toEqual({ missing: ['photo', 'offering', 'availability'] })

        await dataSource.createOffering({ subjectId: 'fizyka', levelIds: ['liceum'], hourlyRate: 90, lengths: [60] })
        expect(await dataSource.getProfileCompleteness()).toEqual({ missing: ['photo', 'availability'] })

        await dataSource.createAvailabilityWindow({ weekday: 3, start: '16:00', end: '18:00' })
        expect(await dataSource.getProfileCompleteness()).toEqual({ missing: ['photo'] })
        expect(await inSearch()).toEqual([])

        await dataSource.updateTutorProfileDetails({ photoUrl: 'data:image/png;base64,AAAA' })
        expect(await dataSource.getProfileCompleteness()).toEqual({ missing: [] })
        expect(await dataSource.searchTutors({ subjectId: 'fizyka' })).toMatchObject([
          { tutorId: 'tutor-new', name: 'Marek Pietrzak', hourlyRate: 90 },
        ])
      })

      it('a tutor drops out of search when the profile becomes incomplete again', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await dataSource.deleteAvailabilityWindow('tutor-anna-availability-1')

        expect(await dataSource.getProfileCompleteness()).toEqual({ missing: ['availability'] })
        expect(await dataSource.searchTutors({})).toEqual([])
      })

      it('a blank bio counts as missing', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await dataSource.updateTutorProfileDetails({ bio: '   ' })

        expect(await dataSource.getProfileCompleteness()).toEqual({ missing: ['bio'] })
      })
    })

    describe('Certificates', () => {
      const cpe = {
        name: 'Certificate of Proficiency in English',
        issuer: 'Cambridge Assessment English',
        year: 2019,
        fileUrl: null,
      }

      it('a Tutor adds a Certificate, shown on their Tutor Profile', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        const created = await dataSource.createCertificate({ ...cpe, name: '  CPE  ', fileUrl: 'data:image/png;base64,AAAA' })

        expect(created).toMatchObject({ name: 'CPE', issuer: 'Cambridge Assessment English', year: 2019, fileUrl: 'data:image/png;base64,AAAA' })
        expect((await dataSource.getTutorProfile('tutor-anna')).certificates).toEqual([created])
        expect((await dataSource.getOwnTutorProfile()).certificates).toEqual([created])
      })

      it('a Tutor updates a Certificate, e.g. removing its file', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')
        const created = await dataSource.createCertificate({ ...cpe, fileUrl: 'data:image/png;base64,AAAA' })

        const updated = await dataSource.updateCertificate(created.id, { ...cpe, year: 2020, fileUrl: null })

        expect(updated).toEqual({ id: created.id, ...cpe, year: 2020, fileUrl: null })
        expect((await dataSource.getTutorProfile('tutor-anna')).certificates).toEqual([updated])
      })

      it('a Tutor deletes a Certificate', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')
        const created = await dataSource.createCertificate(cpe)

        await dataSource.deleteCertificate(created.id)

        expect((await dataSource.getTutorProfile('tutor-anna')).certificates).toEqual([])
      })

      it('refuses a Certificate without a name or issuer', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await expect(dataSource.createCertificate({ ...cpe, name: ' ' })).rejects.toMatchObject({
          code: 'certificate-needs-name',
        })
        await expect(dataSource.createCertificate({ ...cpe, issuer: '' })).rejects.toMatchObject({
          code: 'certificate-needs-issuer',
        })
      })

      it('refuses a year that is not a whole year up to the current one', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        for (const year of [2027, 1899, 2019.5, Number.NaN]) {
          await expect(dataSource.createCertificate({ ...cpe, year })).rejects.toMatchObject({
            code: 'invalid-certificate-year',
          })
        }
        expect(await dataSource.createCertificate({ ...cpe, year: 2026 })).toMatchObject({ year: 2026 })
      })

      it('refuses a file too large to keep in the demo', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        await expect(
          dataSource.createCertificate({ ...cpe, fileUrl: `data:image/png;base64,${'A'.repeat(2_000_000)}` }),
        ).rejects.toMatchObject({ code: 'file-too-large' })
      })

      it("cannot change or delete another tutor's Certificate", async () => {
        const harness = await loggedInAs('tutor-anna')
        const created = await harness.dataSource.createCertificate(cpe)
        await harness.dataSource.logInAs('tutor-new')

        await expect(harness.dataSource.updateCertificate(created.id, cpe)).rejects.toMatchObject({ code: 'not-found' })
        await expect(harness.dataSource.deleteCertificate(created.id)).rejects.toMatchObject({ code: 'not-found' })
      })

      it('is for Tutors only', async () => {
        const { dataSource } = await loggedInAs('student-julia')

        await expect(dataSource.createCertificate(cpe)).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      })
    })

    describe('Availability windows', () => {
      it('a Tutor adds Availability windows, kept in week order and shown in their calendar', async () => {
        const { dataSource } = await loggedInAs('tutor-new')

        const friday = await dataSource.createAvailabilityWindow({ weekday: 5, start: '10:00', end: '12:00' })
        const tuesday = await dataSource.createAvailabilityWindow({ weekday: 2, start: '17:00', end: '19:30' })

        expect(friday).toMatchObject({ weekday: 5, start: '10:00', end: '12:00' })
        expect((await dataSource.getOwnTutorProfile()).availability).toEqual([tuesday, friday])
        // 2026-03-03 is a Tuesday; 17:00 in Warsaw is 16:00 UTC.
        const week = await dataSource.getTutorCalendarWeek({ tutorId: 'tutor-new', weekStart: '2026-03-02' })
        expect(week.days[1]?.slots).toEqual([
          { start: '2026-03-03T16:00:00.000Z', end: '2026-03-03T18:30:00.000Z', status: 'free' },
        ])
      })

      it('a Tutor updates and deletes an Availability window', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        const updated = await dataSource.updateAvailabilityWindow('tutor-anna-availability-1', {
          weekday: 3,
          start: '08:00',
          end: '09:30',
        })
        expect(updated).toEqual({ id: 'tutor-anna-availability-1', weekday: 3, start: '08:00', end: '09:30' })
        expect((await dataSource.getOwnTutorProfile()).availability).toEqual([updated])

        await dataSource.deleteAvailabilityWindow('tutor-anna-availability-1')
        expect((await dataSource.getOwnTutorProfile()).availability).toEqual([])
      })

      it('refuses a window that ends before it starts, or is not a time of day', async () => {
        const { dataSource } = await loggedInAs('tutor-anna')

        for (const window of [
          { weekday: 2, start: '18:00', end: '17:00' },
          { weekday: 2, start: '18:00', end: '18:00' },
          { weekday: 2, start: '25:00', end: '26:00' },
          { weekday: 2, start: '9:00', end: '10:00' },
          { weekday: 8, start: '09:00', end: '10:00' },
        ] as const) {
          // @ts-expect-error: weekday 8 is deliberately out of range in one case
          const attempt: Promise<unknown> = dataSource.createAvailabilityWindow(window)
          await expect(attempt).rejects.toMatchObject({ code: 'invalid-availability-window' })
        }
      })

      it("refuses a window overlapping another of the tutor's windows on the same day; touching is fine", async () => {
        const { dataSource } = await loggedInAs('tutor-anna')
        // tutor-anna is available on Mondays 16:00–20:00.

        await expect(
          dataSource.createAvailabilityWindow({ weekday: 1, start: '19:00', end: '21:00' }),
        ).rejects.toMatchObject({ code: 'availability-windows-overlap' })
        expect(await dataSource.createAvailabilityWindow({ weekday: 1, start: '20:00', end: '21:00' })).toMatchObject({
          start: '20:00',
        })
        expect(await dataSource.createAvailabilityWindow({ weekday: 2, start: '16:00', end: '20:00' })).toMatchObject({
          weekday: 2,
        })
        // A window doesn't overlap itself when it is moved.
        expect(
          await dataSource.updateAvailabilityWindow('tutor-anna-availability-1', { weekday: 1, start: '15:00', end: '19:00' }),
        ).toMatchObject({ start: '15:00' })
      })

      it("cannot change or delete another tutor's Availability window", async () => {
        const { dataSource } = await loggedInAs('tutor-new')

        await expect(
          dataSource.updateAvailabilityWindow('tutor-anna-availability-1', { weekday: 1, start: '08:00', end: '09:00' }),
        ).rejects.toMatchObject({ code: 'not-found' })
        await expect(dataSource.deleteAvailabilityWindow('tutor-anna-availability-1')).rejects.toMatchObject({
          code: 'not-found',
        })
      })

      it('is for Tutors only', async () => {
        const { dataSource } = await loggedInAs('student-julia')

        await expect(
          dataSource.createAvailabilityWindow({ weekday: 1, start: '08:00', end: '09:00' }),
        ).rejects.toMatchObject({ code: 'not-allowed-for-role' })
      })
    })
  })
}
