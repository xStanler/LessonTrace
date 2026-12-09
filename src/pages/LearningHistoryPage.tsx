import { useMemo, useState } from 'react'
import { CountUp } from '@/components/CountUp'
import { Highlighter, Search } from 'lucide-react'
import { Link } from 'react-router'
import { formatDate } from '@/app/format'
import { lessonNotesUrl, quizResultUrl, quizUrl } from '@/app/paths'
import { RequireRole } from '@/app/RequireRole'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { ListSkeleton } from '@/components/Skeleton'
import { buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Role, User } from '@/domain/tutors'
import { cn } from '@/lib/utils'
import { averageScore, loadLessonRecords, type LessonRecord } from './history/lessonRecords'
import { QuizScoreChart } from './history/QuizScoreChart'

/** Every past lesson with its notes and quiz score, searchable through the notes. */
export function LearningHistoryPage() {
  return (
    <RequireRole role="student" title="Historia nauki">
      {(user) => <LearningHistory user={user} />}
    </RequireRole>
  )
}

function streamOf(record: LessonRecord) {
  return `${record.lesson.subject.name} · ${record.lesson.tutorName}`
}

function LearningHistory({ user }: { user: User }) {
  const loaded = loadedOrNull(useDataSourceQuery(loadLessonRecords, [user.id]))
  const [query, setQuery] = useState('')
  const [stream, setStream] = useState<string | null>(null)

  const records = useMemo(() => loaded?.records ?? [], [loaded])
  const streams = useMemo(() => [...new Set(records.map(streamOf))], [records])
  const inStream = stream === null ? records : records.filter((each) => streamOf(each) === stream)
  const needle = query.trim().toLowerCase()
  const shown = needle === '' ? inStream : inStream.filter((each) => searchText(each).includes(needle))

  if (loaded === null) return <ListSkeleton />
  const average = averageScore(inStream)
  const tutors = new Set(records.map((each) => each.lesson.tutorId)).size

  return (
    <div className="mt-2 grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted-foreground">
          {`Lekcje: ${String(records.length)} · korepetytorzy: ${String(tutors)}`}
        </p>
        <label className="relative w-full sm:w-96">
          <span className="sr-only">Szukaj w notatkach</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            placeholder="Szukaj w notatkach"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
            }}
            className="pl-10"
          />
        </label>
      </div>

      {streams.length > 1 && (
        <div role="group" aria-label="Przedmiot i korepetytor" className="flex flex-wrap gap-2">
          {[null, ...streams].map((each) => (
            <button
              key={each ?? 'all'}
              type="button"
              aria-pressed={stream === each}
              onClick={() => {
                setStream(each)
              }}
              className="h-10 rounded-full border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {each ?? 'Wszystkie'}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start">
        <section aria-labelledby="quiz-scores" className="rounded-[22px] border bg-card p-6 text-card-foreground lg:sticky lg:top-6">
          <h2 id="quiz-scores" className="text-xl">Wyniki quizów</h2>
          <p className="mt-2 font-heading text-[44px] leading-none font-semibold tabular-nums">
            {average === null ? '—' : <CountUp value={average} suffix="%" />}
          </p>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">poprawnych odpowiedzi we wszystkich quizach</p>
          <QuizScoreChart records={inStream} />
        </section>

        <section aria-labelledby="history-list" className="grid gap-3">
          <h2 id="history-list" className="text-xl">
            {needle === '' ? 'Minione lekcje' : `Wyniki dla „${query.trim()}”: ${String(shown.length)}`}
          </h2>
          {shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground">
              Nic nie znaleźliśmy. Spróbuj innego słowa.
            </p>
          ) : (
            <ul className="grid gap-3">
              {shown.map((record) => (
                <RecordItem key={record.lesson.id} record={record} needle={needle} side="student" />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function searchText(record: LessonRecord) {
  const notes = record.notes
  return [
    record.lesson.subject.name,
    record.lesson.level.name,
    record.lesson.tutorName,
    notes?.summary ?? '',
    ...(notes?.sections.flatMap((each) => [each.heading, ...each.points]) ?? []),
  ]
    .join(' ')
    .toLowerCase()
}

/** The notes' text around the first match, with the match on the highlighter. */
export function Snippet({ text, needle }: { text: string; needle: string }) {
  const at = needle === '' ? -1 : text.toLowerCase().indexOf(needle)
  if (at < 0) return <>{text.length > 160 ? `${text.slice(0, 160)}…` : text}</>
  const from = Math.max(0, at - 60)
  return (
    <>
      {from > 0 && '…'}
      {text.slice(from, at)}
      <mark className="rounded-sm bg-ai-soft px-0.5 text-foreground">{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length, at + needle.length + 80)}…
    </>
  )
}

/** A past lesson: when, what, the notes' gist and the way to its notes and quiz. */
export function RecordItem({ record, needle, side }: { record: LessonRecord; needle: string; side: Role }) {
  const { lesson, notes, quiz } = record
  const summary = notes?.summary ?? ''
  const matchedText =
    needle === '' || summary.toLowerCase().includes(needle)
      ? summary
      : (notes?.sections.flatMap((each) => each.points).find((each) => each.toLowerCase().includes(needle)) ?? summary)
  const score = quiz === null ? null : quiz.correctCount / Math.max(1, quiz.questionCount)
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 text-card-foreground">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted-foreground">
          {`${formatDate(lesson.start)} · ${lesson.level.name} · ${side === 'student' ? lesson.tutorName : lesson.studentName}`}
        </p>
        <p className="mt-1 font-semibold">{lesson.subject.name}</p>
        {notes === null ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {lesson.recorded ? 'Bez notatek w wersji demonstracyjnej' : 'Lekcja nienagrywana, bez notatek i quizu'}
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            <Snippet text={matchedText} needle={needle} />
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        {quiz !== null && (
          <Link
            to={side === 'student' ? quizUrl(lesson.id) : quizResultUrl(lesson.id)}
            className={cn(
              'inline-flex h-10 items-center rounded-lg px-3 text-sm font-semibold tabular-nums',
              score !== null && score >= 0.6 ? 'bg-success-soft text-success' : 'bg-warning-soft text-warning',
            )}
            aria-label={`Wynik quizu: ${String(quiz.correctCount)} z ${String(quiz.questionCount)}`}
          >
            {`${String(quiz.correctCount)}/${String(quiz.questionCount)}`}
          </Link>
        )}
        {notes !== null && (
          <Link
            to={lessonNotesUrl(lesson.id)}
            className={cn(buttonVariants({ size: 'sm' }), 'bg-ai-soft text-ai-text hover:bg-ai/30')}
          >
            <Highlighter data-icon="inline-start" aria-hidden />
            Notatki
          </Link>
        )}
      </div>
    </li>
  )
}
