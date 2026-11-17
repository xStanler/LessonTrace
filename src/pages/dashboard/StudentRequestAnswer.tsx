import { useDataSource } from '@/app/dataSourceContext'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import { useDomainAction } from '@/app/useDomainAction'
import { Button } from '@/components/ui/button'
import type { LessonRequestView } from '@/domain/requests'

/**
 * What the student can do with their own Lesson Request: withdraw it while
 * it is pending, or accept or decline the tutor's Counter-proposal.
 */
export function StudentRequestAnswer({
  request,
  onAnswered,
}: {
  request: LessonRequestView
  onAnswered?: () => void
}) {
  const dataSource = useDataSource()
  const { error, pending, run } = useDomainAction()
  if (request.status !== 'pending' && request.status !== 'countered') return null

  async function answer(send: () => Promise<unknown>) {
    if (await run(send)) onAnswered?.()
  }

  return (
    <div className="mt-3">
      {request.status === 'countered' ? (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={pending}
            onClick={() => {
              void answer(() => dataSource.acceptCounterProposal(request.id))
            }}
          >
            Przyjmij termin
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => {
              void answer(() => dataSource.declineCounterProposal(request.id))
            }}
          >
            Odrzuć termin
          </Button>
        </div>
      ) : (
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => {
            void answer(() => dataSource.withdrawLessonRequest(request.id))
          }}
        >
          Wycofaj prośbę
        </Button>
      )}
      {error !== null && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {domainErrorMessages[error]}
        </p>
      )}
    </div>
  )
}
