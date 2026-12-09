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
    <LessonPage title="Quiz">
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
        className="mt-2 inline-block text-sm text-primary underline-offset-4 hover:underline"
      >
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
      <div>
        <Button type="submit" disabled={pending}>
          Wyślij odpowiedzi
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
      className="rounded-xl border bg-card p-5 text-card-foreground"
    >
      <p className="font-medium">
        <span className="text-muted-foreground" aria-hidden="true">{`${String(number)}. `}</span>
        <span id={promptId}>{question.prompt}</span>
      </p>
      <div className="mt-3 grid gap-2">
        {question.options.map((option) => (
          <label
            key={option.id}
            className="flex cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/10"
          >
            <input
              type="radio"
              name={question.id}
              value={option.id}
              checked={chosen === option.id}
              onChange={() => {
                onChoose(option.id)
              }}
              className="accent-primary"
            />
            {option.text}
          </label>
        ))}
      </div>
    </div>
  )
}
