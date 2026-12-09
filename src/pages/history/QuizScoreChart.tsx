import { motion } from 'motion/react'
import { formatDate } from '@/app/format'
import type { LessonRecord } from './lessonRecords'

/**
 * Quiz scores in the order they were taken, one bar each. The latest wears the
 * highlighter; the rest sit in a neutral step so the trend reads at a glance.
 */
export function QuizScoreChart({ records }: { records: LessonRecord[] }) {
  const taken = records
    .filter((each): each is LessonRecord & { quiz: NonNullable<LessonRecord['quiz']> } => each.quiz !== null)
    .slice(0, 6)
    .reverse()
  if (taken.length === 0) {
    return <p className="text-sm text-muted-foreground">Wyniki pojawią się po pierwszym rozwiązanym quizie.</p>
  }
  return (
    <figure>
      <ol className="flex h-40 items-end justify-center gap-2 border-b pb-px" aria-label="Wyniki quizów od najstarszego">
        {taken.map((each, index) => {
          const share = each.quiz.questionCount === 0 ? 0 : each.quiz.correctCount / each.quiz.questionCount
          const latest = index === taken.length - 1
          const label = `${String(each.quiz.correctCount)}/${String(each.quiz.questionCount)}`
          return (
            <li key={each.lesson.id} className="flex h-full max-w-16 flex-1 flex-col justify-end gap-1.5 text-center">
              <span className={`text-xs tabular-nums ${latest ? 'font-semibold' : 'text-muted-foreground'}`}>{label}</span>
              <motion.span
                aria-hidden
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                style={{ height: `${String(Math.max(share, 0.08) * 100)}%` }}
                className={`origin-bottom rounded-t-md ${latest ? 'bg-ai' : 'bg-muted'}`}
              />
              <span className="sr-only">{`${formatDate(each.lesson.start)}: ${label}`}</span>
            </li>
          )
        })}
      </ol>
      <div aria-hidden className="mt-2 flex justify-center gap-2">
        {taken.map((each) => (
          <span key={each.lesson.id} className="max-w-16 flex-1 text-center text-[11px] text-muted-foreground tabular-nums">
            {new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'numeric', timeZone: 'Europe/Warsaw' }).format(new Date(each.lesson.start))}
          </span>
        ))}
      </div>
    </figure>
  )
}
