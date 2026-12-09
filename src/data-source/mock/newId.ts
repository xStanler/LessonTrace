/**
 * A fresh id for something created while the demo runs (seed ids are fixed
 * and readable instead), e.g. `student-zofia-mazur-1a2b3c4d`.
 */
export function newId(prefix: string, label = ''): string {
  const slug = asciiSlug(label, '-')
  const random = crypto.randomUUID().slice(0, 8)
  return [prefix, slug, random].filter(Boolean).join('-')
}

/** `Zofia Mazur` → `zofia-mazur` (or `zofia.mazur` with '.'), Polish letters made plain. */
export function asciiSlug(label: string, separator: string): string {
  return label
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, separator)
    .split(separator)
    .filter(Boolean)
    .join(separator)
}
