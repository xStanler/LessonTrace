import { Link } from 'react-router'
import { paths } from '@/app/paths'

/** Placeholder until the Tutor Profile slice (ticket 03). */
export function TutorProfilePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Profil korepetytora
      </h1>
      <p className="mt-8 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
        Pełny profil korepetytora pojawi się tutaj wkrótce.
      </p>
      <Link
        to={paths.findTutor}
        className="mt-6 inline-block text-sm text-primary underline-offset-4 hover:underline"
      >
        Wróć do wyszukiwania
      </Link>
    </div>
  )
}
