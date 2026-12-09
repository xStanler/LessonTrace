import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useDataSource } from '@/app/dataSourceContext'
import { lessonNotesUrl, quizResultUrl } from '@/app/paths'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import type { QuizAnswers, QuizQuestion, QuizResult, QuizView } from '@/domain/lessonNotes'
import type { User } from '@/domain/tutors'
import { Card, LessonPage, LessonHeader, Refusal } from './lessonNotes/LessonPage'
import { QuizResultDetails } from './lessonNotes/QuizResultDetails'
import { useDataSourceQuery } from '@/app/useDataSourceQuery'
import { PageSkeleton } from '@/components/Skeleton'

/** A lesson's Quiz: the student answers it and sees it graded at once. */
export function QuizPage() {
  const { lessonId = '' } = useParams()
  return (
    <LessonPage title="Quiz" narrow>
      {(user) => <QuizContent lessonId={lessonId} user={user} />}
    </LessonPage>
  )
}

function QuizContent({ lessonId, user }: { lessonId: string; user: User }) {
  const loaded = useDataSourceQuery((ds) => ds.getQuiz(lessonId), [lessonId, user.id])
  if (loaded.status === 'loading') return <PageSkeleton />
  if (loaded.status === 'refused') {
    return (
      <Refusal
        code={loaded.code}
        user={user}
        notFound="Do tej lekcji nie ma quizu. Quizy powstają tylko z nagranych lekcji."
      />
    )
  }
  return <QuizBody view={loaded.value} user={user} />
}

function QuizBody({ view, user }: { view: QuizView; user: User }) {
  const [submitted, setSubmitted] = useState<QuizResult | null>(null)
  const result = submitted ?? view.result
  const isStudent = user.id === view.lesson.studentId

  return (
    <>
      <LessonHeader lesson={view.lesson} user={user} />
      <Link
        to={lessonNotesUrl(view.lesson.id)}
        className="mt-3 inline-flex items-center gap-1 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Notatki z lekcji
      </Link>
      {result !== null ? (
        <QuizResultDetails result={result} chosenLabel={isStudent ? 'Twoja odpowiedź' : 'Odpowiedź ucznia'} />
      ) : isStudent ? (
        <QuizForm lessonId={view.lesson.id} questions={view.questions} onSubmitted={setSubmitted} />
      ) : (
        <Card>
          <p>Quiz rozwiązuje uczeń. Gdy go wyśle, zobaczysz tu jego wynik.</p>
          <Link
            to={quizResultUrl(view.lesson.id)}
            className="mt-3 inline-block text-primary underline-offset-4 hover:underline"
          >
            Wynik quizu
          </Link>
        </Card>
      )}
    </>
  )
}

function QuizForm({
  lessonId,
  questions,
  onSubmitted,
}: {
  lessonId: string
  questions: QuizQuestion[]
  onSubmitted: (result: QuizResult) => void
}) {
  const dataSource = useDataSource()
  const { error, pending, run } = useDomainAction()
  const [answers, setAnswers] = useState<QuizAnswers>({})

  async function submit() {
    await run(async () => {
      onSubmitted(await dataSource.submitQuizAnswers(lessonId, answers))
    })
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
      className="mt-6 grid gap-4"
    >
      <div className="grid gap-2">
        <p className="flex justify-between text-sm">
          <span className="font-semibold">{`Odpowiedziano: ${String(Object.keys(answers).length)} z ${String(questions.length)}`}</span>
        </p>
        <div aria-hidden className="flex gap-1.5">
          {questions.map((question) => (
            <span
              key={question.id}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${question.id in answers ? 'bg-ai' : 'bg-muted'}`}
            />
          ))}
        </div>
      </div>
      {questions.map((question, index) => (
        <QuestionField
          key={question.id}
          number={index + 1}
          question={question}
          chosen={answers[question.id]}
          onChoose={(optionId) => {
            setAnswers((current) => ({ ...current, [question.id]: optionId }))
          }}
        />
      ))}
      <FormError code={error} />
      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          Wyślij odpowiedzi
          <ChevronRight data-icon="inline-end" aria-hidden />
        </Button>
      </div>
    </form>
  )
}

function QuestionField({
  number,
  question,
  chosen,
  onChoose,
}: {
  number: number
  question: QuizQuestion
  chosen: string | undefined
  onChoose: (optionId: string) => void
}) {
  const promptId = useId()
  return (
    <div
      role="radiogroup"
      aria-labelledby={promptId}
      className="rounded-[22px] border bg-card p-6 text-card-foreground shadow-card sm:p-8"
    >
      <p className="text-sm text-muted-foreground" aria-hidden="true">{`Pytanie ${String(number)}`}</p>
      <p id={promptId} className="mt-1 font-heading text-[22px] leading-snug font-semibold sm:text-[26px]">
        {question.prompt}
      </p>
      <div className="mt-5 grid gap-2.5">
        {question.options.map((option, index) => (
          <label
            key={option.id}
            className="group flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border bg-card px-4 text-[15px] transition-colors hover:bg-muted has-checked:border-2 has-checked:border-primary has-checked:bg-secondary has-checked:text-secondary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <span
              aria-hidden
              className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-sm font-semibold text-foreground transition-colors group-has-checked:bg-primary group-has-checked:text-primary-foreground"
            >
              {String.fromCharCode(65 + index)}
            </span>
            <input
              type="radio"
              name={question.id}
              value={option.id}
              checked={chosen === option.id}
              onChange={() => {
                onChoose(option.id)
              }}
              className="sr-only"
            />
            <span className="font-mono">{option.text}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
