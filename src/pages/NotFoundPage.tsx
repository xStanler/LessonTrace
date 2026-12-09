import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { buttonVariants } from '@/components/ui/button'

/** Any address the app doesn't know, with a way back. */
export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Nie ma takiej strony</h1>
      <div className="mt-6 rounded-xl border bg-card p-6 text-card-foreground">
        <p className="text-muted-foreground">
          Ten adres nie prowadzi do żadnej strony LessonTrace. Mógł się zmienić albo zawierać literówkę.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to={paths.landing} className={buttonVariants()}>
            Wróć na stronę główną
          </Link>
          <Link to={paths.findTutor} className={buttonVariants({ variant: 'outline' })}>
            Znajdź korepetytora
          </Link>
        </div>
      </div>
    </div>
  )
}
