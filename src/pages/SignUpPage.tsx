import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { parseLogInReturn, paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { RecordingConsentField } from '@/components/RecordingConsentField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Role } from '@/domain/tutors'
import { cn } from '@/lib/utils'

const roleChoices: { role: Role; label: string; description: string }[] = [
  {
    role: 'student',
    label: 'Uczeń',
    description: 'Chcę znaleźć korepetytora i umawiać lekcje.',
  },
  {
    role: 'tutor',
    label: 'Korepetytor',
    description: 'Chcę uczyć: założę profil, dodam ofertę i dostępność.',
  },
]

/** Mock sign-up: name, role and Recording Consent. Creates a local user. */
export function SignUpPage() {
  const session = useSession()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const returnTo = parseLogInReturn(searchParams)
  const { error, pending, run } = useDomainAction()
  const [name, setName] = useState('')
  const [role, setRole] = useState<Role>('student')
  const [recordingConsent, setRecordingConsent] = useState(false)

  async function submit() {
    const done = await run(() => session.signUp({ name, role, recordingConsent }))
    // A new tutor continues straight into filling in the profile; a student
    // goes back to the page that asked them to log in, if any.
    if (done) {
      await navigate(
        role === 'tutor' ? paths.tutorProfileEditor : (returnTo ?? paths.studentDashboard),
      )
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Załóż konto</h1>
      <p className="mt-2 text-muted-foreground">
        To wersja demonstracyjna: konto powstaje tylko w tej przeglądarce i nie
        wymaga hasła.
      </p>

      <form
        className="mt-8 grid gap-6"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <div className="grid gap-2">
          <label htmlFor="sign-up-name" className="text-sm font-medium">
            Imię i nazwisko
          </label>
          <Input
            id="sign-up-name"
            autoComplete="name"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
            }}
            className="h-10"
          />
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Kim jesteś?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {roleChoices.map((choice) => (
              <label
                key={choice.role}
                className={cn(
                  'flex cursor-pointer gap-3 rounded-lg border bg-card p-4 text-card-foreground transition-colors hover:bg-muted has-focus-visible:ring-2 has-focus-visible:ring-ring',
                  role === choice.role && 'border-primary ring-1 ring-primary',
                )}
              >
                <input
                  type="radio"
                  name="role"
                  value={choice.role}
                  checked={role === choice.role}
                  onChange={() => {
                    setRole(choice.role)
                  }}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <span>
                  <span className="block font-medium">{choice.label}</span>
                  <span className="block text-sm text-muted-foreground">
                    {choice.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <RecordingConsentField checked={recordingConsent} onChange={setRecordingConsent} />

        <FormError code={error} />

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" size="lg" disabled={pending}>
            Załóż konto
          </Button>
          <Link
            to={paths.logInAs}
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Masz już konto? Zaloguj się
          </Link>
        </div>
      </form>
    </div>
  )
}
