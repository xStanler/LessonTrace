import { useState, type ReactNode } from 'react'
import { Bell, CreditCard, Download, KeyRound, Mic, Palette, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router'
import { useDataSource } from '@/app/dataSourceContext'
import { paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { useTheme, type ThemePreference } from '@/app/theme'
import { useDomainAction } from '@/app/useDomainAction'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { PasswordInput } from '@/components/PasswordInput'
import { PASSWORD_MIN_LENGTH } from '@/domain/accounts'
import { FormError } from '@/components/FormError'
import { RecordingConsentField } from '@/components/RecordingConsentField'
import { UserAvatar } from '@/components/UserAvatar'
import { Button, buttonVariants } from '@/components/ui/button'
import type { User } from '@/domain/tutors'
import { cn } from '@/lib/utils'

const sections = [
  { id: 'profil', label: 'Profil', icon: UserRound },
  { id: 'logowanie', label: 'Logowanie', icon: KeyRound },
  { id: 'nagrywanie', label: 'Nagrywanie', icon: Mic },
  { id: 'powiadomienia', label: 'Powiadomienia', icon: Bell },
  { id: 'wyglad', label: 'Wygląd', icon: Palette },
  { id: 'dane', label: 'Dane i konto', icon: ShieldCheck },
] as const

/**
 * Any user's settings. The password, Recording Consent and the theme really
 * change; the other sections show what the full product will offer.
 */
export function SettingsPage() {
  const { user } = useSession()
  if (user === undefined) return null

  return (
    <div className="mx-auto max-w-304 px-4 py-8 sm:px-8 sm:py-10">
      <h1 className="text-[32px] leading-tight tracking-[-0.02em] sm:text-[44px]">Ustawienia</h1>
      {user === null ? (
        <div className="mt-6 max-w-xl rounded-2xl border bg-card p-6 text-card-foreground">
          <p>Zaloguj się, aby zmienić ustawienia.</p>
          <Link to={paths.logIn} className={`${buttonVariants()} mt-4`}>
            Zaloguj się
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="Sekcje ustawień" className="max-lg:hidden">
            <ul className="sticky top-6 grid gap-1">
              {sections.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <Icon className="size-4" aria-hidden />
                    {label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  to={paths.billing}
                  className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-[15px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <CreditCard className="size-4" aria-hidden />
                  Subskrypcja
                </Link>
              </li>
            </ul>
          </nav>
          <div className="grid min-w-0 gap-5">
            <ProfileSection user={user} />
            <LogInSection userId={user.id} />
            <ConsentSection user={user} />
            <NotificationsSection />
            <AppearanceSection />
            <DataSection />
          </div>
        </div>
      )}
    </div>
  )
}

function Panel({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-6 rounded-[22px] border bg-card p-6 text-card-foreground sm:p-7"
    >
      <h2 id={`${id}-title`} className="text-xl">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function ProfileSection({ user }: { user: User }) {
  return (
    <Panel id="profil" title="Profil">
      <div className="flex items-center gap-4">
        <UserAvatar user={user} className="size-16" />
        <div>
          <p className="font-semibold">{user.name}</p>
          <p className="text-sm text-muted-foreground">
            {user.roles.includes('tutor') ? 'Korepetytor' : 'Uczeń'} · imię i zdjęcie zmienisz w pełnej wersji
          </p>
        </div>
      </div>
    </Panel>
  )
}

/** The account's e-mail, and a password change that asks for the current one. */
function LogInSection({ userId }: { userId: string }) {
  const dataSource = useDataSource()
  const account = loadedOrNull(useDataSourceQuery((source) => source.getOwnAccount(), [userId]))
  const { error, pending, run } = useDomainAction()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [saved, setSaved] = useState(false)

  async function submit() {
    setSaved(false)
    const done = await run(() => dataSource.changePassword({ currentPassword, newPassword }))
    if (done) {
      setCurrentPassword('')
      setNewPassword('')
      setSaved(true)
    }
  }

  return (
    <Panel id="logowanie" title="Logowanie">
      <dl className="grid gap-1">
        <dt className="text-sm text-muted-foreground">Adres e-mail</dt>
        <dd className="font-mono text-[15px]">{account?.email ?? '…'}</dd>
      </dl>
      <form
        className="mt-6 grid max-w-md gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <h3 className="font-semibold">Zmień hasło</h3>
        <div className="grid gap-2">
          <label htmlFor="current-password" className="text-sm font-semibold">
            Obecne hasło
          </label>
          <PasswordInput
            id="current-password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value)
            }}
          />
        </div>
        <div className="grid gap-2">
          <label htmlFor="new-password" className="text-sm font-semibold">
            Nowe hasło
          </label>
          <PasswordInput
            id="new-password"
            autoComplete="new-password"
            aria-describedby="new-password-hint"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value)
            }}
          />
          <p id="new-password-hint" className="text-[13px] text-muted-foreground">
            Co najmniej {PASSWORD_MIN_LENGTH} znaków.
          </p>
        </div>
        <FormError code={error} />
        <p role="status" className="text-sm text-success empty:hidden">
          {saved && 'Zapisano nowe hasło.'}
        </p>
        <Button type="submit" disabled={pending} className="justify-self-start">
          Zmień hasło
        </Button>
      </form>
    </Panel>
  )
}

function ConsentSection({ user }: { user: User }) {
  const dataSource = useDataSource()
  const { refreshUser } = useSession()
  const { error, pending, run } = useDomainAction()
  const [saved, setSaved] = useState<boolean | null>(null)

  async function changeConsent(recordingConsent: boolean) {
    setSaved(null)
    const done = await run(async () => {
      await dataSource.updateRecordingConsent(recordingConsent)
      await refreshUser()
    })
    if (done) setSaved(recordingConsent)
  }

  return (
    <Panel id="nagrywanie" title="Zgoda na nagrywanie">
      <div className="grid gap-4">
        <RecordingConsentField
          checked={user.recordingConsent}
          disabled={pending}
          onChange={(checked) => {
            void changeConsent(checked)
          }}
        />
        <FormError code={error} />
        <p role="status" className="text-sm text-muted-foreground empty:hidden">
          {saved === true && 'Zapisano: wyrażasz zgodę na nagrywanie.'}
          {saved === false && 'Zapisano: nie wyrażasz zgody na nagrywanie.'}
        </p>
      </div>
    </Panel>
  )
}

const notificationEvents = [
  'Odpowiedź na prośbę o lekcję',
  'Propozycje zmiany terminu',
  'Przypomnienie przed lekcją',
  'Notatki i quiz gotowe',
  'Odwołania lekcji',
]

function NotificationsSection() {
  return (
    <Panel id="powiadomienia" title="Powiadomienia">
      <p className="text-sm text-muted-foreground">
        W wersji demonstracyjnej powiadomienia są tylko w aplikacji. Wysyłkę e-maili włączysz w pełnej wersji.
      </p>
      <table className="mt-4 w-full text-[15px]">
        <thead>
          <tr className="border-b text-left text-[13px] text-muted-foreground">
            <th className="pb-2 font-medium">Zdarzenie</th>
            <th className="w-24 pb-2 text-center font-medium">W aplikacji</th>
            <th className="w-20 pb-2 text-center font-medium">E-mail</th>
          </tr>
        </thead>
        <tbody>
          {notificationEvents.map((event) => (
            <tr key={event} className="border-b last:border-b-0">
              <td className="py-3">{event}</td>
              <td className="text-center">
                <input type="checkbox" checked readOnly disabled aria-label={`${event}: w aplikacji`} className="size-4 accent-primary" />
              </td>
              <td className="text-center">
                <input type="checkbox" disabled aria-label={`${event}: e-mail`} className="size-4 accent-primary" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}

const themeLabels: Record<ThemePreference, string> = { light: 'Jasny', dark: 'Ciemny', system: 'Systemowy' }

function AppearanceSection() {
  const { preference, setPreference } = useTheme()
  return (
    <Panel id="wyglad" title="Wygląd">
      <div role="radiogroup" aria-label="Motyw" className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(themeLabels) as ThemePreference[]).map((each) => (
          <button
            key={each}
            type="button"
            role="radio"
            aria-checked={preference === each}
            onClick={() => {
              setPreference(each)
            }}
            className={cn(
              'grid gap-2.5 rounded-2xl border bg-card p-2.5 pb-3 text-[15px] font-medium transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              preference === each && 'border-2 border-primary bg-secondary text-secondary-foreground hover:bg-secondary',
            )}
          >
            <span aria-hidden className="flex h-14 overflow-hidden rounded-[10px] border">
              {each !== 'dark' && <span className="flex-1 bg-[#F6F4EE]" />}
              {each !== 'light' && <span className="flex-1 bg-[#10131A]" />}
            </span>
            {themeLabels[each]}
          </button>
        ))}
      </div>
    </Panel>
  )
}

function DataSection() {
  return (
    <Panel id="dane" title="Dane i konto (RODO)">
      <div className="grid divide-y">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
          <div>
            <p className="font-semibold">Pobierz moje dane</p>
            <p className="text-sm text-muted-foreground">Profil, lekcje, notatki, wyniki quizów i opinie w jednym pliku</p>
          </div>
          <Button variant="outline" size="sm" disabled>
            <Download data-icon="inline-start" aria-hidden />
            Pobierz dane
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4">
          <div>
            <p className="font-semibold text-destructive">Usuń konto</p>
            <p className="text-sm text-muted-foreground">
              Usuniemy profil, nagrania i notatki. Zaplanowane lekcje zostaną odwołane. Tej operacji nie da się cofnąć.
            </p>
          </div>
          <Button variant="outline" size="sm" disabled className="text-destructive">
            Usuń konto
          </Button>
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">W wersji demonstracyjnej te działania są wyłączone.</p>
    </Panel>
  )
}
