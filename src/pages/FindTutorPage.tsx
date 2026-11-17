import { useSearchParams } from 'react-router'
import { findTutorQueryKeys } from '@/app/paths'
import { useCatalogue } from '@/app/useCatalogue'

/** Placeholder until the find-a-tutor slice: shows the chosen filters. */
export function FindTutorPage() {
  const [params] = useSearchParams()
  const catalogue = useCatalogue()
  const subject = catalogue?.subjects.find(
    (candidate) => candidate.id === params.get(findTutorQueryKeys.subject),
  )
  const level = catalogue?.levels.find(
    (candidate) => candidate.id === params.get(findTutorQueryKeys.level),
  )

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Znajdź korepetytora
      </h1>
      <p className="mt-2 text-muted-foreground">
        {subject?.name ?? 'Wszystkie przedmioty'} ·{' '}
        {level?.name ?? 'Wszystkie poziomy'}
      </p>
      <p className="mt-8 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
        Lista korepetytorów pojawi się tutaj wkrótce.
      </p>
    </div>
  )
}
