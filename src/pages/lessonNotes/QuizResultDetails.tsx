import { useEffect, useId } from 'react'
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion } from 'motion/react'
import { ease, fadeIn } from '@/app/motion'
import { CountUp } from '@/components/CountUp'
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
    <motion.div {...fadeIn} className="mt-6 overflow-hidden rounded-[22px] border bg-card text-card-foreground shadow-card">
      <div className="flex flex-wrap items-center gap-6 border-b p-6 sm:p-8">
        <ScoreRing correct={result.correctCount} total={result.questionCount} />
        <div className="grid gap-1">
          <p className="font-heading text-xl font-semibold">
            {`Wynik: ${String(result.correctCount)} z ${String(result.questionCount)} poprawnych odpowiedzi`}
          </p>
          <p className="text-sm text-muted-foreground">{`Wysłano ${formatDateTime(result.submittedAt)}`}</p>
        </div>
      </div>
      <h2 id={listId} className="sr-only">
        Odpowiedzi
      </h2>
      <ol aria-labelledby={listId}>
        {result.answers.map((answer) => (
          <li
            key={answer.questionId}
            className={`border-b px-6 py-4 last:border-b-0 sm:px-8 ${answer.correct ? '' : 'bg-destructive-soft'}`}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold">{answer.prompt}</p>
              <span
                className={
                  answer.correct
                    ? 'rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-medium text-success'
                    : 'rounded-full bg-card px-2.5 py-0.5 text-xs font-medium text-destructive'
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
    </motion.div>
  )
}

/**
 * The score as a ring in the highlighter colour. It fills to the share answered
 * right as the result appears, and the figure counts up with it.
 */
function ScoreRing({ correct, total }: { correct: number; total: number }) {
  const share = total === 0 ? 0 : (correct / total) * 100
  const reduced = useReducedMotion()
  const fill = useMotionValue(reduced === true ? share : 0)
  const background = useMotionTemplate`conic-gradient(var(--ai) 0 ${fill}%, var(--muted) 0 100%)`
  useEffect(() => {
    const controls = animate(fill, share, { duration: 0.9, ease })
    return () => {
      controls.stop()
    }
  }, [fill, share])
  return (
    <motion.div aria-hidden className="grid size-24 shrink-0 place-items-center rounded-full" style={{ background }}>
      <div className="grid size-18 place-items-center rounded-full bg-card">
        <p className="font-heading text-2xl font-semibold">
          <CountUp value={correct} />
          <span className="text-sm text-muted-foreground">{`/${String(total)}`}</span>
        </p>
      </div>
    </motion.div>
  )
}
