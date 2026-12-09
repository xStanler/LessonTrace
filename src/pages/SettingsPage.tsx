import { useState } from 'react'
import { Link } from 'react-router'
import { useDataSource } from '@/app/dataSourceContext'
import { paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { RecordingConsentField } from '@/components/RecordingConsentField'
import { buttonVariants } from '@/components/ui/button'

/** Any user's settings: Recording Consent, changeable at any time. */
export function SettingsPage() {
  const dataSource = useDataSource()
  const { user, refreshUser } = useSession()
  const { error, pending, run } = useDomainAction()
  const [saved, setSaved] = useState<boolean | null>(null)

  if (user === undefined) return null

  async function changeConsent(recordingConsent: boolean) {
    setSaved(null)
    const done = await run(async () => {
      await dataSource.updateRecordingConsent(recordingConsent)
      await refreshUser()
    })
    if (done) setSaved(recordingConsent)
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Ustawienia</h1>
      {user === null ? (
        <div className="mt-6 rounded-xl border bg-card p-6 text-card-foreground">
          <p>Zaloguj się, aby zmienić ustawienia.</p>
          <Link to={paths.logInAs} className={`${buttonVariants()} mt-4`}>
            Wybierz użytkownika
          </Link>
        </div>
      ) : (
        <section aria-labelledby="settings-consent" className="mt-8 grid gap-3">
          <h2 id="settings-consent" className="text-lg font-semibold">
            Zgoda na nagrywanie
          </h2>
          <RecordingConsentField
            checked={user.recordingConsent}
            disabled={pending}
            onChange={(checked) => {
              void changeConsent(checked)
            }}
          />
          <FormError code={error} />
          <p role="status" className="text-sm text-muted-foreground">
            {saved === true && 'Zapisano: wyrażasz zgodę na nagrywanie.'}
            {saved === false && 'Zapisano: nie wyrażasz zgody na nagrywanie.'}
          </p>
        </section>
      )}
    </div>
  )
}
