import { useDataSource } from '@/app/dataSourceContext'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import { useDomainAction } from '@/app/useDomainAction'
import { Button } from '@/components/ui/button'
import type { LessonRequestView } from '@/domain/requests'

/**
 * What the student can do with their own Lesson Request, as the DataSource
 * allows: withdraw it, or accept or decline the tutor's Counter-proposal.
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
  const { actions } = request

  async function answer(send: () => Promise<unknown>) {
    if (await run(send)) onAnswered?.()
  }

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {actions.acceptCounterProposal && (
          <Button
            size="sm"
            disabled={pending}
            onClick={() => {
              void answer(() => dataSource.acceptCounterProposal(request.id))
            }}
          >
            Przyjmij termin
          </Button>
        )}
        {actions.declineCounterProposal && (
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
        )}
        {actions.withdraw && (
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
      </div>
      {error !== null && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {domainErrorMessages[error]}
        </p>
      )}
    </div>
  )
}
