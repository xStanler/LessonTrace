/**
 * Password hashing for the mock DataSource (ADR 0002). Passwords are never
 * stored as given: each one is salted and stretched with PBKDF2-SHA-256 via
 * Web Crypto, and kept as `pbkdf2-sha256$<iterations>$<salt>$<hash>`.
 */

const ALGORITHM = 'pbkdf2-sha256'
const ITERATIONS = 100_000
const SALT_BYTES = 16
const HASH_BITS = 256

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0))
}

async function derive(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    key,
    HASH_BITS,
  )
  return new Uint8Array(bits)
}

/** A fresh salted hash of `password`, safe to store. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const hash = await derive(password, salt, ITERATIONS)
  return [ALGORITHM, String(ITERATIONS), toBase64(salt), toBase64(hash)].join('$')
}

/** Whether `password` matches a hash made by hashPassword. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 4 || parts[0] !== ALGORITHM) return false
  const [, iterations = '', salt = '', expected = ''] = parts
  const actual = await derive(password, fromBase64(salt), Number(iterations))
  const wanted = fromBase64(expected)
  if (actual.length !== wanted.length) return false
  // Compare every byte, so the time taken doesn't hint at how much matched.
  let difference = 0
  actual.forEach((byte, index) => {
    difference |= byte ^ (wanted[index] ?? 0)
  })
  return difference === 0
}
