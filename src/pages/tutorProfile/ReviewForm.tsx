import { useId, useState, type SyntheticEvent } from 'react'
import { CheckCircle2, Star } from 'lucide-react'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import { useDataSource } from '@/app/dataSourceContext'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type { Review } from '@/domain/profiles'
import type { User } from '@/domain/tutors'
import { cn } from '@/lib/utils'
import { useDataSourceQuery } from '@/app/useDataSourceQuery'

/**
 * The session student's Review of a tutor: written once they have a
 * completed Booking with them, and edited afterwards. There is one per
 * student and tutor.
 */
export function ReviewForm({
  tutorId,
  student,
  onSaved,
}: {
  tutorId: string
  student: User
  onSaved: () => void
}) {
  const eligibility = useDataSourceQuery(
    (ds) => ds.getReviewEligibility(tutorId),
    [tutorId, student.id],
  )

  if (eligibility.status === 'loading') {
    return <p className="text-sm text-muted-foreground">Sprawdzamy, czy możesz wystawić opinię…</p>
  }
  if (eligibility.status === 'refused') return <FormError code={eligibility.code} />
  if (!eligibility.value.eligible) {
    return (
      <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
        {domainErrorMessages['not-eligible-to-review']}
      </p>
    )
  }
  return <EligibleForm tutorId={tutorId} existing={eligibility.value.review} onSaved={onSaved} />
}

function EligibleForm({
  tutorId,
  existing,
  onSaved,
}: {
  tutorId: string
  existing: Review | null
  onSaved: () => void
}) {
  const dataSource = useDataSource()
  const textId = useId()
  const { error, pending, run } = useDomainAction()
  const [hasReview, setHasReview] = useState(existing !== null)
  const [stars, setStars] = useState<number | null>(existing?.stars ?? null)
  const [text, setText] = useState(existing?.text ?? '')
  const [saved, setSaved] = useState(false)

  async function submit(event: SyntheticEvent) {
    event.preventDefault()
    if (stars === null) return
    const done = await run(() => dataSource.saveReview(tutorId, { stars, text }))
    if (!done) return
    setHasReview(true)
    setSaved(true)
    onSaved()
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="grid gap-4 rounded-xl border bg-card p-4 text-card-foreground"
    >
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Ocena</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((position) => (
            <label
              key={position}
              className="cursor-pointer rounded-md p-1 has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name="stars"
                value={position}
                checked={stars === position}
                onChange={() => {
                  setStars(position)
                  setSaved(false)
                }}
                className="sr-only"
                aria-label={`${String(position)} na 5 gwiazdek`}
              />
              <Star
                aria-hidden
                className={cn(
                  'size-7 transition-colors',
                  stars !== null && position <= stars
                    ? 'fill-amber-400 text-amber-400 dark:fill-amber-300 dark:text-amber-300'
                    : 'fill-transparent text-muted-foreground/50 hover:text-amber-400 dark:hover:text-amber-300',
                )}
              />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-1.5">
        <label htmlFor={textId} className="text-sm font-medium">
          Twoja opinia (opcjonalnie)
        </label>
        <Textarea
          id={textId}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setSaved(false)
          }}
          placeholder="Co warto wiedzieć o lekcjach z tym korepetytorem?"
          maxLength={1000}
        />
      </div>

      <FormError code={error} />
      {saved && (
        <p role="status" className="flex items-center gap-2 text-sm font-medium text-primary">
          <CheckCircle2 className="size-4" aria-hidden />
          Dziękujemy! Twoja opinia jest widoczna na profilu.
        </p>
      )}
      <div>
        <Button type="submit" disabled={stars === null || pending} className="h-9">
          {hasReview ? 'Zapisz zmiany' : 'Wystaw opinię'}
        </Button>
      </div>
    </form>
  )
}
