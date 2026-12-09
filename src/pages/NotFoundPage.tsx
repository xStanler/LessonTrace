import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { ErrorScreen } from '@/components/ErrorScreen'
import { buttonVariants } from '@/components/ui/button'

/** Any address the app doesn't know, with a way back. */
export function NotFoundPage() {
  return (
    <ErrorScreen
      code="Błąd 404"
      title="Ten ślad urywa się tutaj"
      actions={
        <>
          <Link to={paths.findTutor} className={buttonVariants({ size: 'lg' })}>
            Znajdź korepetytora
          </Link>
          <Link to={paths.landing} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
            Wróć na stronę główną
          </Link>
        </>
      }
    >
      <p>
        Ten adres nie prowadzi do żadnej strony LessonTrace. Mógł się zmienić albo zawierać literówkę.
      </p>
    </ErrorScreen>
  )
}
