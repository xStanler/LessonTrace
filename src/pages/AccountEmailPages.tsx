import type { ReactNode } from 'react'
import { MailCheck } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { DEMO_PASSWORD } from '@/data-source/demoAccounts'
import { AuthShell } from '@/components/AuthShell'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** The demo sends no e-mail: pages that would rely on one say so and lead to the log-in page. */
function DemoNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
      {children}{' '}
      <Link to={paths.logIn} className="font-medium text-primary underline underline-offset-4">
        Przejdź do logowania
      </Link>
    </p>
  )
}

/** "Check your inbox" after sign-up. */
export function EmailVerificationPage() {
  return (
    <AuthShell>
      <span aria-hidden className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground">
        <MailCheck className="size-7" />
      </span>
      <h1 className="mt-6 text-[32px] leading-tight tracking-[-0.02em]">Sprawdź skrzynkę</h1>
      <p className="mt-3 text-muted-foreground">
        Wysłaliśmy link potwierdzający na Twój adres e-mail. Kliknij go, żeby dokończyć zakładanie konta. Link jest ważny
        24 godziny.
      </p>
      <div className="mt-6 grid gap-3">
        <DemoNote>Podgląd: wersja demonstracyjna nie wysyła e-maili, a konto działa od razu po założeniu.</DemoNote>
        <Link to={paths.landing} className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full')}>
          Wróć na stronę główną
        </Link>
      </div>
    </AuthShell>
  )
}

/**
 * Forgotten password. A reset link needs an e-mail, which the demo can't
 * send, so the page says so instead of pretending to.
 */
export function PasswordResetPage() {
  return (
    <AuthShell>
      <h1 className="text-[32px] leading-tight tracking-[-0.02em]">Nowe hasło</h1>
      <p className="mt-3 text-muted-foreground">
        W pełnej wersji wyślemy na adres konta link do ustawienia nowego hasła. Wersja demonstracyjna nie wysyła
        e-maili, więc tutaj masz dwie drogi:
      </p>
      <ul className="mt-4 grid gap-2 text-[15px]">
        <li className="rounded-xl border px-4 py-3">
          Konta demonstracyjne mają hasło{' '}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[13px]">{DEMO_PASSWORD}</code>.
        </li>
        <li className="rounded-xl border px-4 py-3">
          Hasło do własnego konta zmienisz w ustawieniach, gdy jesteś zalogowany. Jeśli go nie pamiętasz, załóż
          nowe konto.
        </li>
      </ul>
      <div className="mt-6 grid gap-3">
        <Link to={paths.logIn} className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
          Wróć do logowania
        </Link>
        <Link to={paths.signUp} className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full')}>
          Załóż konto
        </Link>
      </div>
    </AuthShell>
  )
}
