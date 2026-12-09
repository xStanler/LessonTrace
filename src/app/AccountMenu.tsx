import { LayoutDashboard, LogOut, Settings, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { UserAvatar } from '@/components/UserAvatar'
import type { User } from '@/domain/tutors'
import { HeaderPopover } from './HeaderPopover'
import { dashboardPathFor, paths } from './paths'
import { useSession } from './session'

const itemClassName =
  'flex h-10 w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none'

/** The logged-in user's menu: their dashboard, switch user, log out. */
export function AccountMenu({ user }: { user: User }) {
  const { logOut } = useSession()
  const navigate = useNavigate()
  const roleLabel = user.roles.includes('tutor') ? 'Korepetytor' : 'Uczeń'

  return (
    <HeaderPopover
      label={`Konto: ${user.name}`}
      triggerClassName="size-10 overflow-hidden rounded-full"
      trigger={<UserAvatar user={user} className="size-9" />}
    >
      {(close) => (
        <>
          <div className="flex items-center gap-3 border-b px-2 pt-1 pb-3">
            <UserAvatar user={user} className="size-10" />
            <div className="min-w-0">
              <p className="truncate font-medium">{user.name}</p>
              <p className="text-sm text-muted-foreground">{roleLabel}</p>
            </div>
          </div>
          <nav className="grid gap-0.5 pt-2" aria-label="Konto">
            <Link to={dashboardPathFor(user)} onClick={close} className={itemClassName}>
              <LayoutDashboard className="size-4 text-muted-foreground" aria-hidden />
              Mój panel
            </Link>
            <Link to={paths.settings} onClick={close} className={itemClassName}>
              <Settings className="size-4 text-muted-foreground" aria-hidden />
              Ustawienia
            </Link>
            <Link to={paths.logIn} onClick={close} className={itemClassName}>
              <Users className="size-4 text-muted-foreground" aria-hidden />
              Zmień użytkownika
            </Link>
            <button
              type="button"
              className={itemClassName}
              onClick={() => {
                close()
                void logOut().then(() => navigate(paths.landing))
              }}
            >
              <LogOut className="size-4 text-muted-foreground" aria-hidden />
              Wyloguj
            </button>
          </nav>
        </>
      )}
    </HeaderPopover>
  )
}
