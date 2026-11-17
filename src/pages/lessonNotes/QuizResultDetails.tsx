import { useId } from 'react'
import { formatDateTime } from '@/app/format'
import type { QuizOption, QuizResult } from '@/domain/lessonNotes'

function optionText(options: QuizOption[], optionId: string): string {
  return options.find((each) => each.id === optionId)?.text ?? '—'
}

/**
 * A graded Quiz: the score, then each question with the student's answer,
 * whether it was right and, if not, the correct answer.
 */
export function QuizResultDetails({
  result,
  chosenLabel,
}: {
  result: QuizResult
  /** How the student's answer is introduced, e.g. "Twoja odpowiedź". */
  chosenLabel: string
}) {
  const listId = useId()
  return (
    <div className="mt-6 rounded-xl border bg-card p-5 text-card-foreground sm:p-6">
      <p className="text-lg font-semibold">
        {`Wynik: ${String(result.correctCount)} z ${String(result.questionCount)} poprawnych odpowiedzi`}
      </p>
      <p className="text-sm text-muted-foreground">{`Wysłano ${formatDateTime(result.submittedAt)}`}</p>
      <h2 id={listId} className="sr-only">
        Odpowiedzi
      </h2>
      <ol aria-labelledby={listId} className="mt-4 grid gap-3">
        {result.answers.map((answer) => (
          <li key={answer.questionId} className="rounded-lg border bg-background p-3 text-foreground">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-medium">{answer.prompt}</p>
              <span
                className={
                  answer.correct
                    ? 'rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                    : 'rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive dark:bg-destructive/20'
                }
              >
                {answer.correct ? 'Dobrze' : 'Źle'}
              </span>
            </div>
            <p className="mt-1 text-sm">{`${chosenLabel}: ${optionText(answer.options, answer.chosenOptionId)}`}</p>
            {!answer.correct && (
              <p className="text-sm text-muted-foreground">
                {`Poprawna odpowiedź: ${optionText(answer.options, answer.correctOptionId)}`}
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
