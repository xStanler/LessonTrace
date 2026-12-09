import { useMemo, useState } from 'react'
import { CountUp } from '@/components/CountUp'
import { Search } from 'lucide-react'
import { formatLessonTime } from '@/app/format'
import { RequireRole } from '@/app/RequireRole'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'
import { ListSkeleton } from '@/components/Skeleton'
import { StatusPill } from '@/components/StatusPill'
import { Input } from '@/components/ui/input'
import type { LessonView } from '@/domain/lessons'
import type { User } from '@/domain/tutors'
import { cn } from '@/lib/utils'
import { RecordItem } from './LearningHistoryPage'
import { averageScore, loadLessonRecords, type LessonRecord } from './history/lessonRecords'

/** The tutor's students, each with their lessons, notes and quiz scores. */
export function TutorStudentsPage() {
  return (
    <RequireRole role="tutor" title="Uczniowie">
      {(user) => <Students user={user} />}
    </RequireRole>
  )
}

interface StudentSummary {
  id: string
  name: string
  subjects: string[]
  records: LessonRecord[]
  next: LessonView | null
  average: number | null
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function summarise(records: LessonRecord[], lessons: LessonView[]): StudentSummary[] {
  const byStudent = new Map<string, StudentSummary>()
  const now = new Date().toISOString()
  for (const lesson of lessons) {
    const entry = byStudent.get(lesson.studentId) ?? {
      id: lesson.studentId,
      name: lesson.studentName,
      subjects: [],
      records: [],
      next: null,
      average: null,
    }
    const subject = `${lesson.subject.name} · ${lesson.level.name}`
    if (!entry.subjects.includes(subject)) entry.subjects.push(subject)
    if (lesson.status === 'scheduled' && lesson.start > now && (entry.next === null || lesson.start < entry.next.start)) {
      entry.next = lesson
    }
    byStudent.set(lesson.studentId, entry)
  }
  for (const record of records) byStudent.get(record.lesson.studentId)?.records.push(record)
  for (const entry of byStudent.values()) entry.average = averageScore(entry.records)
  return [...byStudent.values()].sort((a, b) => b.records.length - a.records.length)
}

function Students({ user }: { user: User }) {
  const loaded = loadedOrNull(useDataSourceQuery(loadLessonRecords, [user.id]))
  const students = useMemo(() => (loaded ? summarise(loaded.records, loaded.lessons) : []), [loaded])
  const [query, setQuery] = useState('')
  const [chosen, setChosen] = useState<string | null>(null)

  if (loaded === null) return <ListSkeleton />
  const shown = students.filter((each) => each.name.toLowerCase().includes(query.trim().toLowerCase()))
  const current = shown.find((each) => each.id === chosen) ?? shown[0]

  return (
    <div className="mt-2 grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted-foreground">{`Uczniowie: ${String(students.length)}`}</p>
        <label className="relative w-full sm:w-80">
          <span className="sr-only">Szukaj ucznia</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            placeholder="Szukaj ucznia"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
            }}
            className="pl-10"
          />
        </label>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground">Brak uczniów</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
          <ul aria-label="Lista uczniów" className="overflow-hidden rounded-[22px] border bg-card">
            {shown.map((student) => (
              <li key={student.id} className="border-b last:border-b-0">
                <button
                  type="button"
                  aria-current={current.id === student.id ? 'true' : undefined}
                  onClick={() => {
                    setChosen(student.id)
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted aria-[current=true]:bg-secondary"
                >
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted font-heading text-sm font-semibold">
                    {initials(student.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{student.name}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">
                      {`${student.subjects[0] ?? ''} · lekcje: ${String(student.records.length)}`}
                    </span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-muted-foreground">
                    {student.average === null ? '—' : `${String(student.average)}%`}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <StudentDetail student={current} />
        </div>
      )}
    </div>
  )
}

function StudentDetail({ student }: { student: StudentSummary }) {
  return (
    <section aria-labelledby="student-name" className="grid gap-4">
      <div className="flex flex-wrap items-center gap-4 rounded-[22px] border bg-card p-5 sm:p-6">
        <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-secondary font-heading text-2xl font-semibold text-secondary-foreground">
          {initials(student.name)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="student-name" className="text-[26px]">{student.name}</h2>
          <p className="text-sm text-muted-foreground">{student.subjects.join(', ')}</p>
        </div>
        <dl className="flex gap-2 text-center">
          <div className="flex flex-col rounded-xl bg-muted px-4 py-2">
            <dt className="text-xs text-muted-foreground">lekcje</dt>
            <dd className="order-first font-heading text-xl font-semibold tabular-nums">{student.records.length}</dd>
          </div>
          <div className={cn('flex flex-col rounded-xl px-4 py-2', student.average === null ? 'bg-muted' : 'bg-ai-soft')}>
            <dt className="text-xs text-muted-foreground">śr. quizów</dt>
            <dd className="order-first font-heading text-xl font-semibold tabular-nums">
              {student.average === null ? '—' : <CountUp value={student.average} suffix="%" />}
            </dd>
          </div>
        </dl>
      </div>

      <div className="grid gap-3">
        <h3 className="text-lg">Lekcje, notatki i wyniki quizów</h3>
        {student.next && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed bg-card p-5">
            <div>
              <p className="font-semibold">Następna lekcja</p>
              <p className="text-sm text-muted-foreground">{formatLessonTime(student.next.start, student.next.length)}</p>
            </div>
            <StatusPill look={{ label: 'zaplanowana', tone: 'neutral' }} />
          </div>
        )}
        {student.records.length === 0 ? (
          <p className="text-sm text-muted-foreground">Jeszcze nie było lekcji.</p>
        ) : (
          <ul className="grid gap-3" aria-label={`Minione lekcje: ${student.name}`}>
            {student.records.map((record) => (
              <RecordItem key={record.lesson.id} record={record} needle="" side="tutor" />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
