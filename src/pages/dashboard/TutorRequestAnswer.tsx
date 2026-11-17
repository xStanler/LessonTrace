import { useId, useState } from 'react'
import { useDataSource } from '@/app/dataSourceContext'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import { useDomainAction } from '@/app/useDomainAction'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { localDateOf, localTimeOf, localToInstant } from '@/data-source/localTime'
import type { LessonRequestView } from '@/domain/requests'

/**
 * The tutor's answer to a Lesson Request: approve, decline with an optional
 * message or, while it is pending, send a Counter-proposal.
 */
export function TutorRequestAnswer({
  request,
  onAnswered,
}: {
  request: LessonRequestView
  onAnswered?: () => void
}) {
  const dataSource = useDataSource()
  const { error, pending, run } = useDomainAction()
  const [mode, setMode] = useState<'choosing' | 'declining' | 'countering'>('choosing')

  async function answer(send: () => Promise<unknown>) {
    if (await run(send)) onAnswered?.()
  }
  const cancel = () => {
    setMode('choosing')
  }

  return (
    <div className="mt-3">
      {mode === 'declining' && (
        <DeclineForm
          busy={pending}
          onCancel={cancel}
          onDecline={(message) => {
            void answer(() => dataSource.declineLessonRequest(request.id, message))
          }}
        />
      )}
      {mode === 'countering' && (
        <CounterProposalForm
          request={request}
          busy={pending}
          onCancel={cancel}
          onSend={(input) => {
            void answer(() => dataSource.sendCounterProposal(request.id, input))
          }}
        />
      )}
      {mode === 'choosing' && (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={pending}
            onClick={() => {
              void answer(() => dataSource.approveLessonRequest(request.id))
            }}
          >
            {(request.clashingStarts ?? []).length > 0
              ? 'Zaakceptuj bez kolidujących terminów'
              : 'Zaakceptuj'}
          </Button>
          {request.actions.counterPropose && (
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() => {
                setMode('countering')
              }}
            >
              Zaproponuj inny termin
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => {
              setMode('declining')
            }}
          >
            Odrzuć
          </Button>
        </div>
      )}
      {error !== null && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {domainErrorMessages[error]}
        </p>
      )}
    </div>
  )
}

function MessageField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        Wiadomość dla ucznia (opcjonalnie)
      </label>
      <Textarea
        id={id}
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
        }}
        rows={3}
      />
    </div>
  )
}

function DeclineForm({
  busy,
  onDecline,
  onCancel,
}: {
  busy: boolean
  onDecline: (message: string) => void
  onCancel: () => void
}) {
  const [message, setMessage] = useState('')
  return (
    <div className="grid gap-2">
      <MessageField value={message} onChange={setMessage} />
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="destructive"
          disabled={busy}
          onClick={() => {
            onDecline(message)
          }}
        >
          Odrzuć prośbę
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
          Anuluj
        </Button>
      </div>
    </div>
  )
}

/**
 * Another date and start time (Warsaw time) for the same lesson, prefilled
 * with the requested one. It need not fall inside the tutor's Availability.
 */
function CounterProposalForm({
  request,
  busy,
  onSend,
  onCancel,
}: {
  request: LessonRequestView
  busy: boolean
  onSend: (input: { start: string; message: string }) => void
  onCancel: () => void
}) {
  const dateId = useId()
  const timeId = useId()
  const [date, setDate] = useState(() => localDateOf(request.start))
  const [time, setTime] = useState(() => localTimeOf(request.start))
  const [message, setMessage] = useState('')
  const complete = date !== '' && time !== ''

  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (complete) onSend({ start: localToInstant(date, time), message })
      }}
    >
      <p className="text-sm font-medium">
        {request.series === undefined
          ? 'Nowy termin lekcji'
          : 'Nowy termin pierwszej lekcji (kolejne co tydzień o tej samej porze)'}
      </p>
      <div className="flex flex-wrap gap-3">
        <div className="grid gap-1">
          <label htmlFor={dateId} className="text-sm">
            Data
          </label>
          <Input
            id={dateId}
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value)
            }}
            className="w-44"
          />
        </div>
        <div className="grid gap-1">
          <label htmlFor={timeId} className="text-sm">
            Godzina
          </label>
          <Input
            id={timeId}
            type="time"
            step={900}
            value={time}
            onChange={(event) => {
              setTime(event.target.value)
            }}
            className="w-32"
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Termin nie musi mieścić się w Twojej dostępności, ale nie może kolidować z innymi lekcjami.
      </p>
      <MessageField value={message} onChange={setMessage} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={busy || !complete}>
          Wyślij propozycję
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
          Anuluj
        </Button>
      </div>
    </form>
  )
}
