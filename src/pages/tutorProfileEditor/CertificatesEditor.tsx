import { Award } from 'lucide-react'
import { useId, useState } from 'react'
import { useDataSource } from '@/app/dataSourceContext'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { DomainErrorCode } from '@/domain/errors'
import type { Certificate } from '@/domain/profiles'
import type { CertificateInput } from '@/domain/tutorProfileManagement'
import {
  fieldLabelClassName,
  formClassName,
  listItemClassName,
  parseNumber,
  readFileAsDataUrl,
} from './editorKit'
import { EditorSection } from './EditorSection'

/** The tutor's Certificates: name, issuer, year and an optional file. */
export function CertificatesEditor({
  certificates,
  onChanged,
}: {
  certificates: Certificate[]
  onChanged: () => void
}) {
  const dataSource = useDataSource()
  const action = useDomainAction()
  const [editing, setEditing] = useState<string | null>(null)

  async function save(certificateId: string | null, input: CertificateInput) {
    const done = await action.run(() =>
      certificateId === null
        ? dataSource.createCertificate(input)
        : dataSource.updateCertificate(certificateId, input),
    )
    if (done) {
      setEditing(null)
      onChanged()
    }
  }

  async function remove(certificateId: string) {
    if (await action.run(() => dataSource.deleteCertificate(certificateId))) onChanged()
  }

  function startEditing(target: string) {
    action.clearError()
    setEditing(target)
  }

  const form = (initial: Certificate | null) => (
    <CertificateForm
      initial={initial}
      pending={action.pending}
      error={action.error}
      onSave={(input) => {
        void save(initial?.id ?? null, input)
      }}
      onCancel={() => {
        setEditing(null)
      }}
    />
  )

  return (
    <EditorSection
      title="Certyfikaty"
      description="Dyplomy i certyfikaty, które uczniowie zobaczą na Twoim profilu. Nie są wymagane."
    >
      {certificates.length === 0 ? (
        editing === null && (
          <p className="text-sm text-muted-foreground">Nie dodano jeszcze certyfikatów.</p>
        )
      ) : (
        <ul aria-label="Twoje certyfikaty" className="grid gap-3">
          {certificates.map((certificate) =>
            editing === certificate.id ? (
              <li key={certificate.id}>{form(certificate)}</li>
            ) : (
              <li key={certificate.id} className={listItemClassName}>
                <div className="flex min-w-0 items-start gap-3">
                  <Award className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <div className="min-w-0">
                    <p className="font-medium break-words">{certificate.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {certificate.issuer} · {certificate.year}
                      {certificate.fileUrl !== null && ' · z plikiem'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Edytuj certyfikat: ${certificate.name}`}
                    onClick={() => {
                      startEditing(certificate.id)
                    }}
                  >
                    Edytuj
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={action.pending}
                    aria-label={`Usuń certyfikat: ${certificate.name}`}
                    onClick={() => {
                      void remove(certificate.id)
                    }}
                  >
                    Usuń
                  </Button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}
      <div className="mt-3">
        {editing === 'new' ? (
          form(null)
        ) : (
          <>
            {editing === null && <FormError code={action.error} />}
            <Button
              variant="outline"
              className="mt-1"
              onClick={() => {
                startEditing('new')
              }}
            >
              Dodaj certyfikat
            </Button>
          </>
        )}
      </div>
    </EditorSection>
  )
}

function CertificateForm({
  initial,
  pending,
  error,
  onSave,
  onCancel,
}: {
  initial: Certificate | null
  pending: boolean
  error: DomainErrorCode | null
  onSave: (input: CertificateInput) => void
  onCancel: () => void
}) {
  const id = useId()
  const [name, setName] = useState(initial?.name ?? '')
  const [issuer, setIssuer] = useState(initial?.issuer ?? '')
  const [year, setYear] = useState(initial ? String(initial.year) : '')
  const [fileUrl, setFileUrl] = useState(initial?.fileUrl ?? null)

  return (
    <form
      className={formClassName}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSave({ name, issuer, year: parseNumber(year), fileUrl })
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2 sm:col-span-2">
          <label htmlFor={`${id}-name`} className={fieldLabelClassName}>
            Nazwa
          </label>
          <Input
            id={`${id}-name`}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
            }}
            className="h-10"
          />
        </div>
        <div className="grid gap-2">
          <label htmlFor={`${id}-issuer`} className={fieldLabelClassName}>
            Wydawca
          </label>
          <Input
            id={`${id}-issuer`}
            value={issuer}
            onChange={(event) => {
              setIssuer(event.target.value)
            }}
            className="h-10"
          />
        </div>
        <div className="grid gap-2">
          <label htmlFor={`${id}-year`} className={fieldLabelClassName}>
            Rok uzyskania
          </label>
          <Input
            id={`${id}-year`}
            type="number"
            inputMode="numeric"
            value={year}
            onChange={(event) => {
              setYear(event.target.value)
            }}
            className="h-10"
          />
        </div>
      </div>

      <div className="grid gap-2">
        <span className={fieldLabelClassName}>Skan certyfikatu (opcjonalnie)</span>
        {fileUrl !== null && (
          <img src={fileUrl} alt="Wybrany skan certyfikatu" className="max-h-40 w-fit rounded-md border" />
        )}
        <div className="flex flex-wrap gap-2">
          <input
            id={`${id}-file`}
            type="file"
            accept="image/*"
            className="peer sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void readFileAsDataUrl(file).then(setFileUrl)
            }}
          />
          <label
            htmlFor={`${id}-file`}
            className={`${buttonVariants({ variant: 'outline', size: 'sm' })} cursor-pointer peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50`}
          >
            {fileUrl === null ? 'Wybierz plik' : 'Zmień plik'}
          </label>
          {fileUrl !== null && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setFileUrl(null)
              }}
            >
              Usuń plik
            </Button>
          )}
        </div>
      </div>

      <FormError code={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          Zapisz certyfikat
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Anuluj
        </Button>
      </div>
    </form>
  )
}
