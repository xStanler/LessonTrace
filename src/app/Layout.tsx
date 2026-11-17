import { Link, Outlet } from 'react-router'
import { paths } from './paths'
import { ThemeSwitch } from './ThemeSwitch'

export function Layout() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <Link to={paths.landing} className="flex items-center gap-2 font-semibold">
            <img src="/favicon.svg" alt="" className="size-7" />
            LessonTrace
          </Link>
          <div className="flex items-center gap-4">
            <nav>
              <Link
                to={paths.findTutor}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Znajdź korepetytora
              </Link>
            </nav>
            <ThemeSwitch />
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t">
        <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-muted-foreground">
          LessonTrace · wersja demonstracyjna
        </div>
      </footer>
    </div>
  )
}
