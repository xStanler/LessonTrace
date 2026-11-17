import { RotateCcw } from 'lucide-react'
import { Link, Outlet, useNavigate } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { AccountMenu } from './AccountMenu'
import { NotificationBell } from './NotificationBell'
import { paths } from './paths'
import { useSession } from './session'
import { ThemeSwitch } from './ThemeSwitch'

export function Layout() {
  const { user, resetDemoData, dataGeneration } = useSession()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-4 sm:gap-4">
          <Link to={paths.landing} className="flex items-center gap-2 font-semibold">
            <img src="/favicon.svg" alt="" className="size-7" />
            <span className="max-sm:sr-only">LessonTrace</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <nav>
              <Link
                to={paths.findTutor}
                aria-label="Znajdź korepetytora"
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                <span className="sm:hidden" aria-hidden>Szukaj</span>
                <span className="max-sm:hidden" aria-hidden>Znajdź korepetytora</span>
              </Link>
            </nav>
            <ThemeSwitch />
            {user === null && (
              <Link
                to={paths.logInAs}
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Zaloguj się
              </Link>
            )}
            {user && (
              <div className="flex items-center gap-1.5">
                <NotificationBell user={user} />
                <AccountMenu user={user} />
              </div>
            )}
          </div>
        </div>
      </header>
      <main key={dataGeneration} className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground">
          <span>LessonTrace · wersja demonstracyjna</span>
          <button
            type="button"
            onClick={() => {
              void resetDemoData().then(() => navigate(paths.landing))
            }}
            className="inline-flex items-center gap-1.5 rounded-md hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Przywróć dane demonstracyjne
          </button>
        </div>
      </footer>
    </div>
  )
}
