import { Link, useParams } from 'react-router'
import { lessonNotesUrl } from '@/app/paths'
import type { User } from '@/domain/tutors'
import { Card, LessonPage, LessonHeader, Refusal } from './lessonNotes/LessonPage'
import { QuizResultDetails } from './lessonNotes/QuizResultDetails'
import { useDataSourceQuery } from '@/app/useDataSourceQuery'
import { PageSkeleton } from '@/components/Skeleton'

/**
 * A lesson's Quiz Result as the tutor sees it: each question, the student's
 * answer and whether it was right.
 */
export function QuizResultPage() {
  const { lessonId = '' } = useParams()
  return (
    <LessonPage title="Wynik quizu" narrow>
      {(user) => <QuizResultContent lessonId={lessonId} user={user} />}
    </LessonPage>
  )
}

const notFound = 'Do tej lekcji nie ma quizu. Quizy powstają tylko z nagranych lekcji.'

function QuizResultContent({ lessonId, user }: { lessonId: string; user: User }) {
  const notes = useDataSourceQuery((ds) => ds.getLessonNotes(lessonId), [lessonId, user.id])
  const result = useDataSourceQuery((ds) => ds.getQuizResult(lessonId), [lessonId, user.id])
  if (notes.status === 'loading' || result.status === 'loading') {
    return <PageSkeleton />
  }
  if (notes.status === 'refused') return <Refusal code={notes.code} user={user} notFound={notFound} />
  if (result.status === 'refused') return <Refusal code={result.code} user={user} notFound={notFound} />

  const isStudent = user.id === notes.value.lesson.studentId
  return (
    <>
      <LessonHeader lesson={notes.value.lesson} user={user} />
      <Link
        to={lessonNotesUrl(lessonId)}
        className="mt-2 inline-block text-sm text-primary underline-offset-4 hover:underline"
      >
        Notatki z lekcji
      </Link>
      {result.value === null ? (
        <Card>
          <p>Uczeń jeszcze nie rozwiązał quizu.</p>
        </Card>
      ) : (
        <QuizResultDetails
          result={result.value}
          chosenLabel={isStudent ? 'Twoja odpowiedź' : 'Odpowiedź ucznia'}
        />
      )}
    </>
  )
}
