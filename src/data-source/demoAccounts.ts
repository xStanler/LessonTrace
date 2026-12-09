import { asciiSlug } from './mock/newId'

/**
 * The password every seeded user logs in with. It is shown openly on the
 * log-in page: the demo personas are shared, so their password is too.
 */
export const DEMO_PASSWORD = 'lekcja-demo'

/** hashPassword(DEMO_PASSWORD), made once so seeding stays synchronous. */
export const DEMO_PASSWORD_HASH =
  'pbkdf2-sha256$100000$Qvq626LyqSUy5D3jB39StA==$AaRZVw4kMgBEBVI91pQEd2nAQoOaCltxfGHMhCbAEVc='

/**
 * The e-mail a seeded user logs in with: their name at example.com (a
 * domain reserved for examples, so it never reaches a real inbox), with a
 * number when two seeded users share a name.
 */
export function demoEmailFor(name: string, taken: ReadonlySet<string>): string {
  const local = asciiSlug(name, '.') || 'uzytkownik'
  let email = `${local}@example.com`
  for (let count = 2; taken.has(email); count += 1) {
    email = `${local}${String(count)}@example.com`
  }
  return email
}
