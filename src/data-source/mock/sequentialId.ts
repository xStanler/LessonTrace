/** The next free sequential id, e.g. `lesson-request-3`. */
export function nextId(prefix: string, taken: { id: string }[]): string {
  const ids = new Set(taken.map((each) => each.id))
  let number = taken.length + 1
  while (ids.has(`${prefix}-${String(number)}`)) number += 1
  return `${prefix}-${String(number)}`
}
