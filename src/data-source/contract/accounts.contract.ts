import { describe, expect, it } from 'vitest'
import type { SignUpInput } from '@/domain/accounts'
import { seedWith, student, tutor } from './fixtures'
import type { ContractSetUp } from './harness'

let signUps = 0

/** A valid sign-up, with a fresh e-mail each time unless one is given. */
function signUpInput(overrides: Partial<SignUpInput> & Pick<SignUpInput, 'name' | 'role'>): SignUpInput {
  signUps += 1
  return {
    email: `nowy${String(signUps)}@example.com`,
    password: 'dobre-haslo-1',
    recordingConsent: true,
    ...overrides,
  }
}

export function describeAccountsContract(setUp: ContractSetUp) {
  const seed = seedWith({
    tutors: [tutor({ id: 'tutor-anna' })],
    students: [student({ id: 'student-julia' })],
    demoUserIds: ['tutor-anna', 'student-julia'],
  })

  describe('sign-up', () => {
    it('signing up as a Student with Recording Consent creates a logged-in Student', async () => {
      const { dataSource } = setUp({ seed })

      const created = await dataSource.signUp(signUpInput({
        name: 'Zofia Mazur',
        role: 'student',
        recordingConsent: true,
      }))

      expect(created).toMatchObject({
        name: 'Zofia Mazur',
        photoUrl: null,
        roles: ['student'],
        recordingConsent: true,
      })
      expect(await dataSource.getSessionUser()).toEqual(created)
    })

    it('signing up without Recording Consent is allowed', async () => {
      const { dataSource } = setUp({ seed })

      const created = await dataSource.signUp(signUpInput({
        name: 'Tomasz Lis',
        role: 'student',
        recordingConsent: false,
      }))

      expect(created.recordingConsent).toBe(false)
    })

    it('a signed-up user is offered among the demo accounts and survives a reload', async () => {
      const { dataSource, reload } = setUp({ seed })
      const created = await dataSource.signUp(signUpInput({
        name: 'Zofia Mazur',
        role: 'student',
        recordingConsent: true,
      }))

      const reloaded = reload()

      expect((await reloaded.listDemoAccounts()).map((each) => each.user.id)).toEqual([
        'tutor-anna',
        'student-julia',
        created.id,
      ])
      expect(await reloaded.getSessionUser()).toMatchObject({ id: created.id })
    })

    it('signing up as a Tutor creates a Tutor with an empty profile that is not yet in search', async () => {
      const { dataSource } = setUp({ seed })

      const created = await dataSource.signUp(signUpInput({
        name: 'Marek Pietrzak',
        role: 'tutor',
        recordingConsent: true,
      }))

      expect(created.roles).toEqual(['tutor'])
      expect(await dataSource.getProfileCompleteness()).toEqual({
        missing: ['photo', 'bio', 'offering', 'availability'],
      })
      expect((await dataSource.searchTutors({})).map((each) => each.tutorId)).toEqual([
        'tutor-anna',
      ])
    })

    it('gives each signed-up user their own id, even with the same name', async () => {
      const { dataSource } = setUp({ seed })

      const first = await dataSource.signUp(signUpInput({ name: 'Jan Nowak', role: 'student', recordingConsent: true }))
      const second = await dataSource.signUp(signUpInput({ name: 'Jan Nowak', role: 'student', recordingConsent: true }))

      expect(second.id).not.toBe(first.id)
      expect(second.id).not.toBe('tutor-anna')
    })

    it('refuses a sign-up without a name', async () => {
      const { dataSource } = setUp({ seed })

      await expect(
        dataSource.signUp(signUpInput({ name: '   ', role: 'student', recordingConsent: true })),
      ).rejects.toMatchObject({ code: 'name-required' })
      expect(await dataSource.getSessionUser()).toBeNull()
    })

    it('welcomes the new user with a Notification', async () => {
      const { dataSource } = setUp({ seed, now: '2026-03-02T09:00:00.000Z' })

      await dataSource.signUp(signUpInput({ name: 'Zofia Mazur', role: 'student', recordingConsent: true }))

      expect(await dataSource.listNotifications()).toMatchObject([
        { type: 'welcome', createdAt: '2026-03-02T09:00:00.000Z', read: false },
      ])
    })
  })

  describe('e-mail and password', () => {
    it('a signed-up user can log out and log back in with their e-mail and password', async () => {
      const { dataSource, reload } = setUp({ seed })
      const created = await dataSource.signUp(
        signUpInput({ name: 'Zofia Mazur', role: 'student', email: 'zofia@example.com', password: 'tajne-haslo' }),
      )
      await dataSource.logOut()

      const reloaded = reload()
      expect(await reloaded.logIn({ email: ' Zofia@Example.com ', password: 'tajne-haslo' })).toMatchObject({
        id: created.id,
      })
      expect(await reloaded.getSessionUser()).toMatchObject({ id: created.id })
      expect(await reloaded.getOwnAccount()).toEqual({ email: 'zofia@example.com' })
    })

    it('refuses a wrong password and an unknown e-mail with the same answer', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.signUp(signUpInput({ name: 'Zofia Mazur', role: 'student', email: 'zofia@example.com' }))
      await dataSource.logOut()

      await expect(dataSource.logIn({ email: 'zofia@example.com', password: 'zle-haslo' })).rejects.toMatchObject({
        code: 'invalid-credentials',
      })
      await expect(dataSource.logIn({ email: 'nikt@example.com', password: 'dobre-haslo-1' })).rejects.toMatchObject({
        code: 'invalid-credentials',
      })
      expect(await dataSource.getSessionUser()).toBeNull()
    })

    it('refuses an e-mail that is malformed or already has an account, whatever its case', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.signUp(signUpInput({ name: 'Zofia Mazur', role: 'student', email: 'zofia@example.com' }))

      await expect(
        dataSource.signUp(signUpInput({ name: 'Jan Nowak', role: 'student', email: 'jan.example.com' })),
      ).rejects.toMatchObject({ code: 'email-invalid' })
      await expect(
        dataSource.signUp(signUpInput({ name: 'Jan Nowak', role: 'student', email: 'ZOFIA@example.com' })),
      ).rejects.toMatchObject({ code: 'email-taken' })
    })

    it('refuses a password shorter than 8 characters', async () => {
      const { dataSource } = setUp({ seed })

      await expect(
        dataSource.signUp(signUpInput({ name: 'Jan Nowak', role: 'student', password: 'krotkie' })),
      ).rejects.toMatchObject({ code: 'password-too-short' })
      expect(await dataSource.getSessionUser()).toBeNull()
    })

    it('never keeps the password as given', async () => {
      const { dataSource, persistence } = setUp({ seed })

      await dataSource.signUp(signUpInput({ name: 'Jan Nowak', role: 'student', password: 'bardzo-tajne-haslo' }))

      expect(JSON.stringify(persistence.load())).not.toContain('bardzo-tajne-haslo')
    })

    it('seeded users log in with an e-mail made from their name and the demo password', async () => {
      const { dataSource } = setUp({
        seed: seedWith({ students: [student({ id: 'student-julia', name: 'Julia Zielińska' })] }),
      })

      const loggedIn = await dataSource.logIn({ email: 'julia.zielinska@example.com', password: 'lekcja-demo' })

      expect(loggedIn).toMatchObject({ id: 'student-julia' })
    })

    it('changes the password once the current one is given', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.signUp(
        signUpInput({ name: 'Jan Nowak', role: 'student', email: 'jan@example.com', password: 'stare-haslo' }),
      )

      await expect(
        dataSource.changePassword({ currentPassword: 'zle-haslo', newPassword: 'nowe-haslo-123' }),
      ).rejects.toMatchObject({ code: 'wrong-current-password' })
      await expect(
        dataSource.changePassword({ currentPassword: 'stare-haslo', newPassword: 'krotkie' }),
      ).rejects.toMatchObject({ code: 'password-too-short' })
      await dataSource.changePassword({ currentPassword: 'stare-haslo', newPassword: 'nowe-haslo-123' })
      await dataSource.logOut()

      await expect(dataSource.logIn({ email: 'jan@example.com', password: 'stare-haslo' })).rejects.toMatchObject({
        code: 'invalid-credentials',
      })
      expect(await dataSource.logIn({ email: 'jan@example.com', password: 'nowe-haslo-123' })).toMatchObject({
        name: 'Jan Nowak',
      })
    })

    it('refuses account details and password changes to a visitor', async () => {
      const { dataSource } = setUp({ seed })

      await expect(dataSource.getOwnAccount()).rejects.toMatchObject({ code: 'not-logged-in' })
      await expect(
        dataSource.changePassword({ currentPassword: 'x', newPassword: 'nowe-haslo-123' }),
      ).rejects.toMatchObject({ code: 'not-logged-in' })
    })
  })

  describe('Recording Consent', () => {
    it('a user can withdraw and later give Recording Consent at any time', async () => {
      const { dataSource, reload } = setUp({ seed })
      await dataSource.logInAs('student-julia')

      expect(await dataSource.updateRecordingConsent(false)).toMatchObject({
        id: 'student-julia',
        recordingConsent: false,
      })
      expect(await reload().getSessionUser()).toMatchObject({ recordingConsent: false })

      await dataSource.updateRecordingConsent(true)
      expect(await dataSource.getSessionUser()).toMatchObject({ recordingConsent: true })
    })

    it('Tutors can change it too', async () => {
      const { dataSource } = setUp({ seed })
      await dataSource.logInAs('tutor-anna')

      await dataSource.updateRecordingConsent(false)

      expect(await dataSource.getSessionUser()).toMatchObject({ recordingConsent: false })
    })

    it('refuses a visitor who is not logged in', async () => {
      const { dataSource } = setUp({ seed })

      await expect(dataSource.updateRecordingConsent(false)).rejects.toMatchObject({
        code: 'not-logged-in',
      })
    })
  })
}
