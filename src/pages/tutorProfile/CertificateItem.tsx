import { useId, useState } from 'react'
import { Award } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Certificate } from '@/domain/profiles'

/** A Certificate with a "show certificate" button that reveals its file. */
export function CertificateItem({ certificate }: { certificate: Certificate }) {
  const [shown, setShown] = useState(false)
  const fileId = useId()

  return (
    <li className="rounded-lg border bg-card p-4 text-card-foreground">
      <div className="flex items-start gap-3">
        <Award className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{certificate.name}</p>
          <p className="text-sm text-muted-foreground">
            {certificate.issuer} · {certificate.year}
          </p>
        </div>
      </div>
      {certificate.fileUrl !== null && (
        <>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            aria-expanded={shown}
            aria-controls={fileId}
            onClick={() => {
              setShown((current) => !current)
            }}
          >
            {shown ? 'Ukryj certyfikat' : 'Pokaż certyfikat'}
          </Button>
          <div id={fileId} hidden={!shown} className="mt-3">
            {shown && (
              <img
                src={certificate.fileUrl}
                alt={`Certyfikat: ${certificate.name}`}
                className="w-full max-w-md rounded-md border"
              />
            )}
          </div>
        </>
      )}
    </li>
  )
}
