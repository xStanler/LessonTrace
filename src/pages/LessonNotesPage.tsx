import { Link, useParams } from 'react-router'
import { quizResultUrl, quizUrl } from '@/app/paths'
import { buttonVariants } from '@/components/ui/button'
import type { LessonNotesView, NoLessonNotesReason, QuizStatus } from '@/domain/lessonNotes'
import type { User } from '@/domain/tutors'
import { Card, LessonPage, LessonHeader, Refusal } from './lessonNotes/LessonPage'
import { useDataSourceQuery } from '@/app/useDataSourceQuery'
import { PageSkeleton } from '@/components/Skeleton'

const noNotesExplanations: Record<NoLessonNotesReason, string> = {
  'not-recorded':
    'Ta lekcja nie była nagrywana, bo korepetytor lub uczeń nie wyraził zgody na nagrywanie. Bez nagrania nie powstają notatki ani quiz (cena lekcji jest taka sama).',
  'lesson-not-finished': 'Notatki i quiz pojawią się po zakończeniu lekcji.',
  'lesson-not-held': 'Ta lekcja się nie odbyła, więc nie ma do niej notatek ani quizu.',
  'notes-not-available':
    'Ta lekcja była nagrywana, ale w wersji demonstracyjnej notatki i quizy mają tylko wybrane minione lekcje.',
}

/** Lesson Notes for a past lesson, the same for its tutor and student. */
export function LessonNotesPage() {
  const { lessonId = '' } = useParams()
  return (
    <LessonPage title="Notatki z lekcji">
      {(user) => <LessonNotesContent lessonId={lessonId} user={user} />}
    </LessonPage>
  )
}

function LessonNotesContent({ lessonId, user }: { lessonId: string; user: User }) {
  const loaded = useDataSourceQuery((ds) => ds.getLessonNotes(lessonId), [lessonId, user.id])
  if (loaded.status === 'loading') return <PageSkeleton />
  if (loaded.status === 'refused') {
    return (
      <Refusal code={loaded.code} user={user} notFound="Nie znaleźliśmy tej lekcji wśród Twoich lekcji." />
    )
  }
  const view = loaded.value
  return (
    <>
      <LessonHeader lesson={view.lesson} user={user} />
      <NotesBody view={view} />
      {view.quiz !== null && (
        <QuizBox lessonId={lessonId} quiz={view.quiz} isStudent={user.id === view.lesson.studentId} />
      )}
    </>
  )
}

function NotesBody({ view }: { view: LessonNotesView }) {
  if (view.notes === null) {
    return (
      <Card>
        <p className="font-semibold">Brak notatek do tej lekcji</p>
        <p className="mt-1 text-sm text-muted-foreground">{noNotesExplanations[view.noNotesReason]}</p>
      </Card>
    )
  }
  return (
    <Card>
      <p>{view.notes.summary}</p>
      {view.notes.sections.map((section) => (
        <section key={section.heading} className="mt-5">
          <h2 className="font-semibold">{section.heading}</h2>
          <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm">
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-5 text-xs text-muted-foreground">
        Notatki przygotowała sztuczna inteligencja na podstawie nagrania lekcji (wersja demonstracyjna).
      </p>
    </Card>
  )
}

/** "1 pytanie", "3 pytania", "5 pytań", "22 pytania"… */
function questionCount(count: number): string {
  const lastDigit = count % 10
  const lastTwo = count % 100
  const word =
    count === 1
      ? 'pytanie'
      : lastDigit >= 2 && lastDigit <= 4 && (lastTwo < 12 || lastTwo > 14)
        ? 'pytania'
        : 'pytań'
  return `${String(count)} ${word}`
}

function QuizBox({
  lessonId,
  quiz,
  isStudent,
}: {
  lessonId: string
  quiz: QuizStatus
  isStudent: boolean
}) {
  return (
    <Card>
      <h2 className="font-semibold">Quiz</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {`${questionCount(quiz.questionCount)} jednokrotnego wyboru, sprawdzane automatycznie.`}
      </p>
      {isStudent ? (
        <Link to={quizUrl(lessonId)} className={`${buttonVariants({ variant: 'default' })} mt-4`}>
          {quiz.taken ? 'Zobacz swój wynik' : 'Rozwiąż quiz'}
        </Link>
      ) : quiz.taken ? (
        <Link to={quizResultUrl(lessonId)} className={`${buttonVariants({ variant: 'default' })} mt-4`}>
          Wynik quizu
        </Link>
      ) : (
        <p className="mt-3 text-sm">Uczeń jeszcze nie rozwiązał quizu.</p>
      )}
    </Card>
  )
}
