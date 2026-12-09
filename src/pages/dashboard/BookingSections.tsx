import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { formatDateTime } from '@/app/format'
import { paths } from '@/app/paths'
import { DashboardSection } from '@/components/DashboardSection'
import type { LateCancellationRequestView } from '@/domain/cancellation'
import type { LessonSeriesView, LessonView } from '@/domain/lessons'
import type { RescheduleProposalView } from '@/domain/reschedule'
import type { Role, User } from '@/domain/tutors'
import { CancelSeriesAction } from './CancelSeriesAction'
import { LateCancellationRequestList } from './LateCancellationRequestList'
import { LessonCancellationActions } from './LessonCancellationActions'
import { LessonList } from './LessonList'
import { LessonNotesLinks } from './LessonNotesLinks'
import { LessonRequestList } from './LessonRequestList'
import { LessonSeriesList } from './LessonSeriesList'
import { NextLessonBanner } from './NextLessonBanner'
import { OwnReviewList } from './OwnReviewList'
import { RescheduleAction } from './RescheduleAction'
import { RescheduleProposalList } from './RescheduleProposalList'
import { loadedOrNull, useDataSourceQuery } from '@/app/useDataSourceQuery'

function upcoming(lessons: LessonView[] | null): LessonView[] | null {
  return lessons?.filter((each) => each.status === 'scheduled') ?? null
}

/** Lessons that took place (or were recorded as a No-show), newest first. */
function past(lessons: LessonView[] | null): LessonView[] | null {
  return (
    lessons
      ?.filter((each) => each.status === 'completed' || each.status === 'no-show')
      .reverse() ?? null
  )
}

/** The Reschedule Proposal action shown with each upcoming lesson. */
function rescheduleLesson(
  proposals: RescheduleProposalView[] | null,
  side: Role,
  onProposed: () => void,
) {
  return (lesson: LessonView) => (
    <RescheduleAction
      target={{ kind: 'lesson', lessonId: lesson.id }}
      originalStart={lesson.start}
      length={lesson.length}
      proposals={proposals}
      side={side}
      onProposed={onProposed}
    />
  )
}

/** Cancelling a lesson, asking for a Late Cancellation, or marking a No-show. */
function callOffLesson(
  requests: LateCancellationRequestView[] | null,
  side: Role,
  onChanged: () => void,
) {
  return (lesson: LessonView) => (
    <LessonCancellationActions
      lesson={lesson}
      side={side}
      lateCancellationRequests={requests}
      onChanged={onChanged}
    />
  )
}

/** The Reschedule Proposal action that fills a date skipped from a series. */
function fillSkippedDate(
  proposals: RescheduleProposalView[] | null,
  side: Role,
  onProposed: () => void,
) {
  return (series: LessonSeriesView, skippedStart: string) => (
    <RescheduleAction
      target={{ kind: 'skipped-series-date', bookingId: series.id, skippedStart }}
      originalStart={skippedStart}
      length={series.length}
      proposals={proposals}
      side={side}
      label={`Zaproponuj termin zamiast ${formatDateTime(skippedStart)}`}
      onProposed={onProposed}
    />
  )
}

/**
 * The Tutor Dashboard's booking sections: incoming Lesson Requests to
 * answer, the schedule and past lessons. Answering a request refreshes them
 * all.
 */
export function TutorBookingSections({ user, aside }: { user: User; aside?: ReactNode }) {
  const [version, setVersion] = useState(0)
  const requests = loadedOrNull(useDataSourceQuery((ds) => ds.listLessonRequests(), [user.id], version))
  const lessons = loadedOrNull(useDataSourceQuery((ds) => ds.listLessons(), [user.id], version))
  const series = loadedOrNull(useDataSourceQuery((ds) => ds.listLessonSeries(), [user.id], version))
  const proposals = loadedOrNull(useDataSourceQuery((ds) => ds.listRescheduleProposals(), [user.id], version))
  const lateCancellations = loadedOrNull(
    useDataSourceQuery((ds) => ds.listLateCancellationRequests(), [user.id], version),
  )
  const refresh = () => {
    setVersion((each) => each + 1)
  }
  const pendingLateCancellations =
    lateCancellations?.filter((each) => each.status === 'pending') ?? null
  // Open requests: those to answer and Counter-proposals awaiting the student.
  const pending =
    requests?.filter(
      (each) =>
        each.tutorId === user.id &&
        (each.status === 'pending' ||
          each.status === 'countered' ||
          each.status === 'counter-declined'),
    ) ?? null

  return (
    <div className="grid gap-8">
      <NextLessonBanner lessons={upcoming(lessons)} side="tutor" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid min-w-0 gap-8">
          <DashboardSection title="Prośby o lekcje">
            <LessonRequestList
              requests={pending}
              side="tutor"
              empty="Nie masz oczekujących próśb o lekcje."
              onAnswered={refresh}
            />
          </DashboardSection>
          <DashboardSection title="Propozycje zmiany terminu">
            <RescheduleProposalList proposals={proposals} side="tutor" onAnswered={refresh} />
          </DashboardSection>
          <DashboardSection title="Prośby o odwołanie lekcji">
            <LateCancellationRequestList
              requests={pendingLateCancellations}
              side="tutor"
              empty="Nie masz oczekujących próśb o odwołanie lekcji."
              onAnswered={refresh}
            />
          </DashboardSection>
          <DashboardSection title="Twój grafik">
            <LessonList
              lessons={upcoming(lessons)}
              side="tutor"
              empty="Nie masz jeszcze zaplanowanych lekcji."
              actions={(lesson) => (
                <>
                  {rescheduleLesson(proposals, 'tutor', refresh)(lesson)}
                  {callOffLesson(lateCancellations, 'tutor', refresh)(lesson)}
                </>
              )}
            />
          </DashboardSection>
          <DashboardSection title="Minione lekcje">
            <LessonList
              lessons={past(lessons)}
              side="tutor"
              empty="Nie masz jeszcze minionych lekcji."
              actions={(lesson) => (
                <>
                  <LessonNotesLinks lesson={lesson} side="tutor" />
                  {callOffLesson(lateCancellations, 'tutor', refresh)(lesson)}
                </>
              )}
            />
          </DashboardSection>
        </div>
        <div className="grid min-w-0 gap-8">
          {aside}
          <DashboardSection title="Cykle lekcji">
            <LessonSeriesList
              series={series}
              side="tutor"
              empty="Nie masz jeszcze cykli lekcji."
              skippedDateAction={fillSkippedDate(proposals, 'tutor', refresh)}
              actions={(each) => <CancelSeriesAction series={each} onCancelled={refresh} />}
            />
          </DashboardSection>
        </div>
      </div>
    </div>
  )
}

/**
 * The Student Dashboard's booking sections: upcoming lessons, the Lesson
 * Requests the student sent with their status, Lesson Series, past lessons
 * and the student's own Reviews.
 */
export function StudentBookingSections({ user }: { user: User }) {
  const [version, setVersion] = useState(0)
  const requests = loadedOrNull(useDataSourceQuery((ds) => ds.listLessonRequests(), [user.id], version))
  const lessons = loadedOrNull(useDataSourceQuery((ds) => ds.listLessons(), [user.id], version))
  const series = loadedOrNull(useDataSourceQuery((ds) => ds.listLessonSeries(), [user.id], version))
  const proposals = loadedOrNull(useDataSourceQuery((ds) => ds.listRescheduleProposals(), [user.id], version))
  const lateCancellations = loadedOrNull(
    useDataSourceQuery((ds) => ds.listLateCancellationRequests(), [user.id], version),
  )
  const refresh = () => {
    setVersion((each) => each + 1)
  }
  const sent = requests?.filter((each) => each.studentId === user.id) ?? null

  return (
    <div className="grid gap-8">
      <NextLessonBanner lessons={upcoming(lessons)} side="student" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="grid min-w-0 gap-8">
          <DashboardSection title="Propozycje zmiany terminu">
            <RescheduleProposalList proposals={proposals} side="student" onAnswered={refresh} />
          </DashboardSection>
          {lateCancellations !== null && lateCancellations.length > 0 && (
            <DashboardSection title="Twoje prośby o odwołanie lekcji">
              <LateCancellationRequestList
                requests={lateCancellations}
                side="student"
                empty="Nie masz próśb o odwołanie lekcji."
              />
            </DashboardSection>
          )}
          <DashboardSection title="Nadchodzące lekcje">
            <LessonList
              lessons={upcoming(lessons)}
              side="student"
              empty="Nie masz jeszcze zaplanowanych lekcji."
              actions={(lesson) => (
                <>
                  {rescheduleLesson(proposals, 'student', refresh)(lesson)}
                  {callOffLesson(lateCancellations, 'student', refresh)(lesson)}
                </>
              )}
            />
            <Link
              to={paths.findTutor}
              className="mt-2 inline-block text-primary underline-offset-4 hover:underline"
            >
              Znajdź korepetytora
            </Link>
          </DashboardSection>
          <DashboardSection title="Minione lekcje">
            <LessonList
              lessons={past(lessons)}
              side="student"
              empty="Tu pojawią się Twoje minione lekcje z notatkami i quizami."
              actions={(lesson) => <LessonNotesLinks lesson={lesson} side="student" />}
            />
          </DashboardSection>
        </div>
        <div className="grid min-w-0 gap-8">
          <DashboardSection title="Twoje prośby o lekcje">
            <LessonRequestList
              requests={sent}
              side="student"
              empty="Nie masz jeszcze żadnych próśb o lekcje."
              onAnswered={refresh}
            />
          </DashboardSection>
          <DashboardSection title="Twoje cykle lekcji">
            <LessonSeriesList
              series={series}
              side="student"
              empty="Nie masz jeszcze cykli lekcji. Cotygodniowy cykl zarezerwujesz na profilu korepetytora."
              skippedDateAction={fillSkippedDate(proposals, 'student', refresh)}
              actions={(each) => <CancelSeriesAction series={each} onCancelled={refresh} />}
            />
          </DashboardSection>
          <DashboardSection title="Twoje opinie">
            <OwnReviewList user={user} />
          </DashboardSection>
        </div>
      </div>
    </div>
  )
}
