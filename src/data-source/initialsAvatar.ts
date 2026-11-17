/**
 * A generated placeholder photo: the person's initials on a coloured square,
 * as an inline SVG data URI, so the demo never loads images from elsewhere.
 * The colour is derived from the name, so it is stable between reloads.
 */
export function initialsAvatar(name: string): string {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase('pl'))
    .join('')
  let hash = 0
  for (const character of name) {
    hash = (hash * 31 + (character.codePointAt(0) ?? 0)) % 360
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">` +
    `<rect width="96" height="96" fill="hsl(${String(hash)} 45% 38%)"/>` +
    `<text x="48" y="48" dy="0.35em" text-anchor="middle" fill="#fff" ` +
    `font-family="system-ui, sans-serif" font-size="38" font-weight="600">` +
    `${initials}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
