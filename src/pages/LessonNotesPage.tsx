import { ArrowRight, Highlighter } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { cn } from '@/lib/utils'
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
      <div className="mt-2 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <NotesBody view={view} />
        {view.quiz !== null && (
          <QuizBox lessonId={lessonId} quiz={view.quiz} isStudent={user.id === view.lesson.studentId} />
        )}
      </div>
    </>
  )
}

function NotesBody({ view }: { view: LessonNotesView }) {
  if (view.notes === null) {
    return (
      <Card>
        <p className="font-heading text-xl font-semibold">Brak notatek do tej lekcji</p>
        <p className="mt-2 text-muted-foreground">{noNotesExplanations[view.noNotesReason]}</p>
      </Card>
    )
  }
  return (
    <div className="grid min-w-0">
      <p className="mt-6 flex gap-3 rounded-xl bg-ai-soft px-4 py-3 text-sm text-foreground">
        <Highlighter className="mt-0.5 size-4 shrink-0 text-ai-text" aria-hidden />
        Notatki przygotowała sztuczna inteligencja na podstawie nagrania lekcji (wersja
        demonstracyjna). Mogą zawierać błędy: jeśli coś się nie zgadza, zapytaj korepetytora.
      </p>
      <Card>
        <h2 className="text-xl">Podsumowanie</h2>
        <p className="mt-3 text-[17px] leading-relaxed">{view.notes.summary}</p>
      </Card>
      {view.notes.sections.map((section) => (
        <Card key={section.heading}>
          <h2 className="text-xl">{section.heading}</h2>
          {isFormulas(section.heading) ? (
            <ul className="mt-4 grid gap-1.5 rounded-xl bg-ai-soft px-5 py-4 font-mono text-[15px] tabular-nums">
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          ) : (
            <ol className="mt-4 grid gap-3">
              {section.points.map((point, index) => (
                <li key={point} className="flex gap-3 leading-relaxed">
                  <span
                    aria-hidden
                    className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-xs font-semibold text-secondary-foreground tabular-nums"
                  >
                    {index + 1}
                  </span>
                  {point}
                </li>
              ))}
            </ol>
          )}
        </Card>
      ))}
    </div>
  )
}

/** Sections of formulas read best set in mono, on the highlighter. */
function isFormulas(heading: string) {
  return /wzor|wzór/i.test(heading)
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
    <aside className="grid gap-3 rounded-[24px] bg-ai p-6 text-ai-foreground lg:sticky lg:top-6 lg:mt-6">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Highlighter className="size-4" aria-hidden />
        Quiz do tej lekcji
      </p>
      <h2 className="text-[26px] leading-tight">Sprawdź, co zostało w głowie</h2>
      <p className="text-[15px]">
        {`${questionCount(quiz.questionCount)} jednokrotnego wyboru, sprawdzane automatycznie.`}
      </p>
      {isStudent ? (
        <Link to={quizUrl(lessonId)} className={quizButton}>
          {quiz.taken ? 'Zobacz swój wynik' : 'Rozwiąż quiz'}
          <ArrowRight data-icon="inline-end" aria-hidden />
        </Link>
      ) : quiz.taken ? (
        <Link to={quizResultUrl(lessonId)} className={quizButton}>
          Wynik quizu
          <ArrowRight data-icon="inline-end" aria-hidden />
        </Link>
      ) : (
        <p className="text-sm font-medium">Uczeń jeszcze nie rozwiązał quizu.</p>
      )}
    </aside>
  )
}

/** A dark button on the highlighter, the way ink sits on yellow. */
const quizButton = cn(
  buttonVariants({ size: 'lg' }),
  'mt-1 w-full bg-ai-foreground text-ai hover:bg-[color-mix(in_srgb,var(--ai-foreground),var(--ai)_12%)]',
)
