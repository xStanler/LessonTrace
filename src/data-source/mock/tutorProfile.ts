import { localDateOf } from '@/data-source/localTime'
import type { SeedTutorProfile } from '@/data-source/seed'
import { DomainError } from '@/domain/errors'
import type { Certificate } from '@/domain/profiles'
import type {
  AvailabilityWindowInput,
  CertificateInput,
  OfferingInput,
  OwnTutorProfile,
  TutorProfileDetailsInput,
} from '@/domain/tutorProfileManagement'
import {
  LESSON_LENGTHS,
  type AvailabilityWindow,
  type Offering,
  type User,
} from '@/domain/tutors'
import { requireRole } from './actor'
import { CATALOGUE } from './catalogue'
import { newId } from './newId'
import type { MockState, MockStore } from './store'

/**
 * The longest image or file URL (in characters) the demo keeps. Everything
 * is stored in the browser, whose storage is only a few megabytes.
 */
const MAX_FILE_URL_LENGTH = 1_000_000

function emptyProfile(tutorId: string): SeedTutorProfile {
  return { tutorId, bio: '', approved: false, offerings: [], availability: [] }
}

function ownProfileRecord(state: MockState, tutor: User): SeedTutorProfile {
  return state.tutorProfiles.find((each) => each.tutorId === tutor.id) ?? emptyProfile(tutor.id)
}

/** Replaces the tutor's profile record, creating it if they had none. */
function withProfile(
  state: MockState,
  tutor: User,
  change: (profile: SeedTutorProfile) => SeedTutorProfile,
): MockState {
  const existing = state.tutorProfiles.some((each) => each.tutorId === tutor.id)
  const updated = change(ownProfileRecord(state, tutor))
  return {
    ...state,
    tutorProfiles: existing
      ? state.tutorProfiles.map((each) => (each.tutorId === tutor.id ? updated : each))
      : [...state.tutorProfiles, updated],
  }
}

export function checkFileUrl(url: string | null): void {
  if (url !== null && url.length > MAX_FILE_URL_LENGTH) {
    throw new DomainError('file-too-large')
  }
}

export function getOwnTutorProfile(state: MockState): OwnTutorProfile {
  const tutor = requireRole(state, 'tutor')
  const profile = ownProfileRecord(state, tutor)
  return {
    tutorId: tutor.id,
    name: tutor.name,
    photoUrl: tutor.photoUrl,
    bio: profile.bio,
    offerings: profile.offerings,
    certificates: state.certificates
      .filter((each) => each.tutorId === tutor.id)
      .map(({ id, name, issuer, year, fileUrl }) => ({ id, name, issuer, year, fileUrl })),
    availability: profile.availability,
  }
}

/** Sets the session tutor's photo and/or bio. */
export function updateTutorProfileDetails(
  store: MockStore,
  input: TutorProfileDetailsInput,
): OwnTutorProfile {
  const tutor = requireRole(store.read(), 'tutor')
  if (input.photoUrl !== undefined) checkFileUrl(input.photoUrl)

  const photoUrl = input.photoUrl === undefined ? tutor.photoUrl : input.photoUrl
  const state = store.update((current) => {
    const withUser = {
      ...current,
      users: current.users.map((each) => (each.id === tutor.id ? { ...each, photoUrl } : each)),
    }
    return input.bio === undefined
      ? withUser
      : withProfile(withUser, tutor, (profile) => ({ ...profile, bio: input.bio?.trim() ?? '' }))
  })
  return getOwnTutorProfile(state)
}

// Offerings

/** Checks an Offering against the rules and returns it tidied up. */
function validOffering(input: OfferingInput): OfferingInput {
  if (!CATALOGUE.subjects.some((subject) => subject.id === input.subjectId)) {
    throw new DomainError('not-in-catalogue', `Unknown Subject ${input.subjectId}`)
  }
  if (input.levelIds.length === 0) throw new DomainError('offering-needs-level')
  const unknownLevel = input.levelIds.find(
    (levelId) => !CATALOGUE.levels.some((level) => level.id === levelId),
  )
  if (unknownLevel !== undefined) {
    throw new DomainError('not-in-catalogue', `Unknown Level ${unknownLevel}`)
  }
  if (input.lengths.length === 0) throw new DomainError('offering-needs-length')
  if (input.lengths.some((length) => !LESSON_LENGTHS.includes(length))) {
    throw new DomainError('invalid-lesson-length')
  }
  if (!Number.isFinite(input.hourlyRate) || input.hourlyRate <= 0) {
    throw new DomainError('hourly-rate-not-positive')
  }
  return {
    subjectId: input.subjectId,
    // Catalogue and length order, without duplicates.
    levelIds: CATALOGUE.levels.map((level) => level.id).filter((id) => input.levelIds.includes(id)),
    hourlyRate: input.hourlyRate,
    lengths: LESSON_LENGTHS.filter((length) => input.lengths.includes(length)),
  }
}

function requireOwnOffering(state: MockState, tutor: User, offeringId: string): Offering {
  const found = ownProfileRecord(state, tutor).offerings.find((each) => each.id === offeringId)
  if (found === undefined) throw new DomainError('not-found', `No Offering ${offeringId}`)
  return found
}

export function createOffering(store: MockStore, input: OfferingInput): Offering {
  const tutor = requireRole(store.read(), 'tutor')
  const created: Offering = { id: newId(`${tutor.id}-offering`), ...validOffering(input) }
  store.update((state) =>
    withProfile(state, tutor, (profile) => ({ ...profile, offerings: [...profile.offerings, created] })),
  )
  return created
}

export function updateOffering(store: MockStore, offeringId: string, input: OfferingInput): Offering {
  const tutor = requireRole(store.read(), 'tutor')
  requireOwnOffering(store.read(), tutor, offeringId)
  const updated: Offering = { id: offeringId, ...validOffering(input) }
  store.update((state) =>
    withProfile(state, tutor, (profile) => ({
      ...profile,
      offerings: profile.offerings.map((each) => (each.id === offeringId ? updated : each)),
    })),
  )
  return updated
}

export function deleteOffering(store: MockStore, offeringId: string): void {
  const tutor = requireRole(store.read(), 'tutor')
  requireOwnOffering(store.read(), tutor, offeringId)
  store.update((state) =>
    withProfile(state, tutor, (profile) => ({
      ...profile,
      offerings: profile.offerings.filter((each) => each.id !== offeringId),
    })),
  )
}

// Certificates

const EARLIEST_CERTIFICATE_YEAR = 1900

function validCertificate(input: CertificateInput, now: string): CertificateInput {
  const name = input.name.trim()
  const issuer = input.issuer.trim()
  if (name === '') throw new DomainError('certificate-needs-name')
  if (issuer === '') throw new DomainError('certificate-needs-issuer')
  const currentYear = Number(localDateOf(now).slice(0, 4))
  if (
    !Number.isInteger(input.year) ||
    input.year < EARLIEST_CERTIFICATE_YEAR ||
    input.year > currentYear
  ) {
    throw new DomainError('invalid-certificate-year')
  }
  checkFileUrl(input.fileUrl)
  return { name, issuer, year: input.year, fileUrl: input.fileUrl }
}

function requireOwnCertificate(state: MockState, tutor: User, certificateId: string): void {
  if (!state.certificates.some((each) => each.id === certificateId && each.tutorId === tutor.id)) {
    throw new DomainError('not-found', `No Certificate ${certificateId}`)
  }
}

export function createCertificate(store: MockStore, now: string, input: CertificateInput): Certificate {
  const tutor = requireRole(store.read(), 'tutor')
  const created: Certificate = { id: newId(`${tutor.id}-certificate`), ...validCertificate(input, now) }
  store.update((state) => ({
    ...state,
    certificates: [...state.certificates, { ...created, tutorId: tutor.id }],
  }))
  return created
}

export function updateCertificate(
  store: MockStore,
  now: string,
  certificateId: string,
  input: CertificateInput,
): Certificate {
  const tutor = requireRole(store.read(), 'tutor')
  requireOwnCertificate(store.read(), tutor, certificateId)
  const updated: Certificate = { id: certificateId, ...validCertificate(input, now) }
  store.update((state) => ({
    ...state,
    certificates: state.certificates.map((each) =>
      each.id === certificateId ? { ...updated, tutorId: tutor.id } : each,
    ),
  }))
  return updated
}

export function deleteCertificate(store: MockStore, certificateId: string): void {
  const tutor = requireRole(store.read(), 'tutor')
  requireOwnCertificate(store.read(), tutor, certificateId)
  store.update((state) => ({
    ...state,
    certificates: state.certificates.filter((each) => each.id !== certificateId),
  }))
}

// Availability windows

const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d$/

function validWindow(input: AvailabilityWindowInput): AvailabilityWindowInput {
  if (
    !Number.isInteger(input.weekday) ||
    input.weekday < 1 ||
    input.weekday > 7 ||
    !TIME_OF_DAY.test(input.start) ||
    !TIME_OF_DAY.test(input.end) ||
    input.end <= input.start
  ) {
    throw new DomainError('invalid-availability-window')
  }
  return { weekday: input.weekday, start: input.start, end: input.end }
}

/** Windows on the same day may touch but not overlap. */
function checkNoOverlap(others: AvailabilityWindow[], window: AvailabilityWindowInput): void {
  const overlapping = others.some(
    (each) => each.weekday === window.weekday && each.start < window.end && window.start < each.end,
  )
  if (overlapping) throw new DomainError('availability-windows-overlap')
}

function inWeekOrder(windows: AvailabilityWindow[]): AvailabilityWindow[] {
  return [...windows].sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start))
}

function requireOwnWindow(state: MockState, tutor: User, windowId: string): void {
  if (!ownProfileRecord(state, tutor).availability.some((each) => each.id === windowId)) {
    throw new DomainError('not-found', `No Availability window ${windowId}`)
  }
}

export function createAvailabilityWindow(
  store: MockStore,
  input: AvailabilityWindowInput,
): AvailabilityWindow {
  const tutor = requireRole(store.read(), 'tutor')
  const window = validWindow(input)
  checkNoOverlap(ownProfileRecord(store.read(), tutor).availability, window)
  const created: AvailabilityWindow = { id: newId(`${tutor.id}-availability`), ...window }
  store.update((state) =>
    withProfile(state, tutor, (profile) => ({
      ...profile,
      availability: inWeekOrder([...profile.availability, created]),
    })),
  )
  return created
}

export function updateAvailabilityWindow(
  store: MockStore,
  windowId: string,
  input: AvailabilityWindowInput,
): AvailabilityWindow {
  const tutor = requireRole(store.read(), 'tutor')
  requireOwnWindow(store.read(), tutor, windowId)
  const window = validWindow(input)
  checkNoOverlap(
    ownProfileRecord(store.read(), tutor).availability.filter((each) => each.id !== windowId),
    window,
  )
  const updated: AvailabilityWindow = { id: windowId, ...window }
  store.update((state) =>
    withProfile(state, tutor, (profile) => ({
      ...profile,
      availability: inWeekOrder(
        profile.availability.map((each) => (each.id === windowId ? updated : each)),
      ),
    })),
  )
  return updated
}

export function deleteAvailabilityWindow(store: MockStore, windowId: string): void {
  const tutor = requireRole(store.read(), 'tutor')
  requireOwnWindow(store.read(), tutor, windowId)
  store.update((state) =>
    withProfile(state, tutor, (profile) => ({
      ...profile,
      availability: profile.availability.filter((each) => each.id !== windowId),
    })),
  )
}
