import { RotateCcw } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { ErrorScreen } from '@/components/ErrorScreen'
import { Button, buttonVariants } from '@/components/ui/button'

/** Something on our side failed. Also the router's error element. */
export function ServerErrorPage() {
  return (
    <ErrorScreen
      code="Błąd 500"
      title="Coś poszło nie tak po naszej stronie"
      actions={
        <>
          <Button
            size="lg"
            onClick={() => {
              window.location.reload()
            }}
          >
            <RotateCcw data-icon="inline-start" aria-hidden />
            Spróbuj ponownie
          </Button>
          <Link to={paths.landing} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
            Wróć na stronę główną
          </Link>
        </>
      }
    >
      <p>Twoje lekcje, notatki i wyniki quizów są bezpieczne. Spróbuj za chwilę.</p>
    </ErrorScreen>
  )
}
