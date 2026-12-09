import { Menu, RotateCcw } from 'lucide-react'
import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { Logo } from '@/components/Logo'
import type { User } from '@/domain/tutors'
import { cn } from '@/lib/utils'
import { AccountMenu } from './AccountMenu'
import { HeaderPopover } from './HeaderPopover'
import { ease, fadeIn } from './motion'
import { NotificationBell } from './NotificationBell'
import { landingSections, paths } from './paths'
import { useSession } from './session'
import { ThemeSwitch } from './ThemeSwitch'

interface NavItem {
  to: string
  label: string
  /** Shorter label for phones, where the header has little room. */
  short?: string
  /** Active only on this exact path, not on the paths below it. */
  end?: boolean
}

/** The header links: what each kind of visitor comes here to do. */
function navItemsFor(user: User | null): NavItem[] {
  if (user?.roles.includes('tutor')) {
    return [
      { to: paths.tutorDashboard, label: 'Pulpit', end: true },
      { to: paths.tutorCalendar, label: 'Kalendarz' },
      { to: paths.tutorStudents, label: 'Uczniowie' },
      { to: paths.tutorProfileEditor, label: 'Mój profil' },
    ]
  }
  if (user) {
    return [
      { to: paths.findTutor, label: 'Znajdź korepetytora', short: 'Szukaj' },
      { to: paths.studentDashboard, label: 'Moje lekcje', end: true },
      { to: paths.learningHistory, label: 'Historia nauki' },
    ]
  }
  return [
    { to: paths.findTutor, label: 'Znajdź korepetytora', short: 'Szukaj' },
    { to: landingSections.forTutors, label: 'Dla korepetytorów' },
    { to: landingSections.forParents, label: 'Dla rodziców' },
    { to: paths.pricing, label: 'Cennik' },
  ]
}

const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative flex h-9 items-center rounded-lg px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
    isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
  )

/**
 * A new page starts at its top; a link to a section ("/#dla-rodzicow")
 * scrolls to that section once the page has drawn it.
 */
function useScrollOnNavigate() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 })
      return
    }
    const frame = requestAnimationFrame(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [pathname, hash])
}

export function Layout() {
  const { user, resetDemoData, dataGeneration } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  useScrollOnNavigate()
  const items = navItemsFor(user ?? null)
  // Section links are anchors on the landing page, never "current".
  const isAnchor = (to: string) => to.includes('#')

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-304 items-center gap-2 px-4 sm:gap-6 sm:px-8">
          <Link
            to={paths.landing}
            aria-label="LessonTrace — strona główna"
            className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Logo hideWordmarkOnPhones />
          </Link>

          <nav aria-label="Główna nawigacja" className="flex-1 max-md:hidden">
            <ul className="isolate flex items-center gap-1">
              {items.map((item) => (
                <li key={item.to}>
                  {isAnchor(item.to) ? (
                    <Link to={item.to} className={navLinkClassName({ isActive: false })}>
                      {item.label}
                    </Link>
                  ) : (
                    <NavLink to={item.to} end={item.end} className={navLinkClassName}>
                      {({ isActive }) => (
                        <>
                          {/* One surface that slides to the current page, instead of each link lighting up. */}
                          {isActive && (
                            <motion.span
                              layoutId="nav-current"
                              aria-hidden
                              className="absolute inset-0 -z-10 rounded-lg bg-muted"
                              transition={{ duration: 0.36, ease }}
                            />
                          )}
                          {item.label}
                        </>
                      )}
                    </NavLink>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex-1 md:hidden" />

          <div className="flex items-center gap-1 sm:gap-2">
            <ThemeSwitch />
            {user === null && (
              <Link
                to={paths.logIn}
                className="flex h-10 items-center rounded-lg px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                Zaloguj się
              </Link>
            )}
            {user && (
              <>
                <NotificationBell user={user} />
                <AccountMenu user={user} />
              </>
            )}
            <div className="md:hidden">
              <HeaderPopover
                label="Menu"
                triggerClassName="size-10"
                trigger={<Menu className="size-5" aria-hidden />}
              >
                {(close) => (
                  <nav aria-label="Menu" className="grid gap-0.5">
                    {items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={close}
                        className="flex h-10 items-center rounded-md px-3 text-sm font-medium hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </nav>
                )}
              </HeaderPopover>
            </div>
          </div>
        </div>
      </header>

      <main key={dataGeneration} className="flex-1">
        {/* Each page arrives with the one short fade and rise; query changes on the same page don't replay it. */}
        <motion.div key={location.pathname} {...fadeIn}>
          <Outlet />
        </motion.div>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto max-w-304 px-4 pt-12 pb-8 sm:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
            <div>
              <Logo />
              <p className="mt-3 max-w-64 text-sm text-muted-foreground">
                Korepetycje online 1:1 z notatkami z lekcji i quizem.
              </p>
            </div>
            <FooterColumn
              title="Produkt"
              links={[
                { to: paths.findTutor, label: 'Znajdź korepetytora' },
                { to: landingSections.howItWorks, label: 'Jak to działa' },
                { to: landingSections.forParents, label: 'Dla rodziców' },
              ]}
            />
            <FooterColumn
              title="Dla korepetytorów"
              links={[
                { to: paths.signUp, label: 'Załóż profil' },
                { to: paths.pricing, label: 'Cennik' },
                { to: paths.tutorOnboarding, label: 'Pierwsze kroki' },
              ]}
            />
            <FooterColumn
              title="Demo"
              links={[
                { to: paths.parentView, label: 'Widok rodzica' },
                { to: paths.emailTemplates, label: 'Szablony e-maili' },
              ]}
            />
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-sm text-muted-foreground">
            <span>© 2026 LessonTrace · wersja demonstracyjna</span>
            <button
              type="button"
              onClick={() => {
                void resetDemoData().then(() => navigate(paths.landing))
              }}
              className="inline-flex items-center gap-2 rounded-md hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <RotateCcw className="size-4" aria-hidden />
              Przywróć dane demonstracyjne
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FooterColumn({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <div>
      <p className="text-sm font-semibold">{title}</p>
      <ul className="mt-3 grid gap-2 text-sm">
        {links.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className="text-muted-foreground hover:text-foreground">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
