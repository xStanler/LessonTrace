import { useId, useState } from 'react'
import { useDataSource } from '@/app/dataSourceContext'
import { formatDateTime, formatLessonTime } from '@/app/format'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { StatusPill, type StatusLook } from '@/components/StatusPill'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type { RescheduleProposalStatus, RescheduleProposalView } from '@/domain/reschedule'
import type { Role } from '@/domain/tutors'
import { ListSkeleton } from '@/components/Skeleton'
import { motion } from 'motion/react'
import { fadeIn } from '@/app/motion'

const statusLooks: Record<RescheduleProposalStatus, StatusLook> = {
  pending: { label: 'Czeka na odpowiedź' },
  accepted: { label: 'Przyjęta', tone: 'positive' },
  declined: { label: 'Odrzucona', tone: 'negative' },
  lapsed: { label: 'Wygasła' },
}

/**
 * Reschedule Proposals sent and received, newest first. The side a pending
 * one was sent to accepts or declines it here.
 */
export function RescheduleProposalList({
  proposals,
  side,
  onAnswered,
}: {
  proposals: RescheduleProposalView[] | null
  side: Role
  /** Called after the user accepted or declined a proposal. */
  onAnswered: () => void
}) {
  if (proposals === null) return <ListSkeleton />
  if (proposals.length === 0) {
    return <p>Nie masz propozycji zmiany terminu. Zaproponujesz ją przy zaplanowanej lekcji.</p>
  }

  return (
    <motion.ul className="mt-1 grid gap-3" {...fadeIn}>
      {proposals.map((proposal) => (
        <ProposalItem key={proposal.id} proposal={proposal} side={side} onAnswered={onAnswered} />
      ))}
    </motion.ul>
  )
}

function ProposalItem({
  proposal,
  side,
  onAnswered,
}: {
  proposal: RescheduleProposalView
  side: Role
  onAnswered: () => void
}) {
  const otherName = side === 'tutor' ? proposal.studentName : proposal.tutorName
  const sentByMe = proposal.proposedBy === side
  const originalLabel =
    proposal.target.kind === 'skipped-series-date'
      ? 'Pominięty termin z cyklu'
      : proposal.status === 'accepted'
        ? 'Poprzedni termin'
        : 'Obecny termin'

  return (
    <li
      aria-label={`${otherName}, ${proposal.subject.name}, ${formatLessonTime(proposal.start, proposal.length)}`}
      className="rounded-2xl border bg-card p-5 text-card-foreground"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-base font-semibold text-foreground">{otherName}</p>
        <StatusPill look={statusLooks[proposal.status]} />
      </div>
      <p className="mt-1 text-sm">{`${proposal.subject.name} · ${proposal.level.name}`}</p>
      <p className="text-sm text-muted-foreground">
        {`${originalLabel}: ${formatLessonTime(proposal.originalStart, proposal.length)}`}
      </p>
      <p className="text-sm font-medium">
        {`Nowy termin: ${formatLessonTime(proposal.start, proposal.length)}`}
      </p>
      <p className="text-xs text-muted-foreground">
        {sentByMe ? 'Zaproponowana przez Ciebie' : `Zaproponowana przez: ${otherName}`}
      </p>
      {proposal.messages.length > 0 && (
        <div className="mt-2 grid gap-2">
          {proposal.messages.map((message) => (
            <figure key={`${message.from}-${message.sentAt}`} className="rounded-lg bg-muted px-3 py-2 text-sm">
              <figcaption className="text-xs text-muted-foreground">
                {message.from === side ? 'Ty' : otherName}:
              </figcaption>
              <blockquote className="whitespace-pre-line text-muted-foreground">
                {message.text}
              </blockquote>
            </figure>
          ))}
        </div>
      )}
      {proposal.status === 'pending' && (
        <p className="mt-2 text-xs text-muted-foreground">
          {`Bez odpowiedzi propozycja wygaśnie ${formatDateTime(proposal.lapsesAt)}, a lekcja zostanie w obecnym terminie.`}
        </p>
      )}
      {proposal.canAnswer && (
        <Answer proposal={proposal} onAnswered={onAnswered} />
      )}
    </li>
  )
}

/** Accept or decline, with an optional message to the proposer. */
function Answer({
  proposal,
  onAnswered,
}: {
  proposal: RescheduleProposalView
  onAnswered: () => void
}) {
  const dataSource = useDataSource()
  const messageId = useId()
  const [message, setMessage] = useState('')
  const { error, pending, run } = useDomainAction()

  async function answer(send: () => Promise<unknown>) {
    if (await run(send)) onAnswered()
  }

  return (
    <div className="mt-3 grid gap-2">
      <label htmlFor={messageId} className="text-sm font-medium">
        Odpowiedź (opcjonalnie)
      </label>
      <Textarea
        id={messageId}
        rows={2}
        value={message}
        onChange={(event) => {
          setMessage(event.target.value)
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={pending}
          onClick={() => {
            void answer(() => dataSource.acceptRescheduleProposal(proposal.id, message))
          }}
        >
          Przyjmij nowy termin
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => {
            void answer(() => dataSource.declineRescheduleProposal(proposal.id, message))
          }}
        >
          Odrzuć
        </Button>
      </div>
      <FormError code={error} />
    </div>
  )
}
