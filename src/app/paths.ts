export const paths = {
  landing: '/',
  findTutor: '/korepetytorzy',
} as const

/** Search params for find-a-tutor; values are catalogue ids. */
export const findTutorQueryKeys = {
  subject: 'przedmiot',
  level: 'poziom',
} as const

export function findTutorUrl(filters: { subjectId?: string; levelId?: string }) {
  const params = new URLSearchParams()
  if (filters.subjectId) params.set(findTutorQueryKeys.subject, filters.subjectId)
  if (filters.levelId) params.set(findTutorQueryKeys.level, filters.levelId)
  const query = params.toString()
  return query ? `${paths.findTutor}?${query}` : paths.findTutor
}
