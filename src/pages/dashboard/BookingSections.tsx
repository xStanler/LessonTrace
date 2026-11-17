import { useState } from 'react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { useLessonRequests } from '@/app/useLessonRequests'
import { useLessons } from '@/app/useLessons'
import { useLessonSeries } from '@/app/useLessonSeries'
import { DashboardSection } from '@/components/DashboardSection'
import type { LessonView } from '@/domain/lessons'
import type { User } from '@/domain/tutors'
import { LessonList } from './LessonList'
import { LessonNotesLinks } from './LessonNotesLinks'
import { LessonRequestList } from './LessonRequestList'
import { LessonSeriesList } from './LessonSeriesList'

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

/**
 * The Tutor Dashboard's booking sections: incoming Lesson Requests to
 * answer, the schedule and past lessons. Answering a request refreshes them
 * all.
 */
export function TutorBookingSections({ user }: { user: User }) {
  const [version, setVersion] = useState(0)
  const requests = useLessonRequests(user.id, version)
  const lessons = useLessons(user.id, version)
  const series = useLessonSeries(user.id, version)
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
    <>
      <DashboardSection title="Prośby o lekcje">
        <LessonRequestList
          requests={pending}
          side="tutor"
          empty="Nie masz oczekujących próśb o lekcje."
          onAnswered={() => {
            setVersion((each) => each + 1)
          }}
        />
      </DashboardSection>
      <DashboardSection title="Twój grafik">
        <LessonList
          lessons={upcoming(lessons)}
          side="tutor"
          empty="Nie masz jeszcze zaplanowanych lekcji."
        />
      </DashboardSection>
      <DashboardSection title="Cykle lekcji">
        <LessonSeriesList series={series} side="tutor" empty="Nie masz jeszcze cykli lekcji." />
      </DashboardSection>
      <DashboardSection title="Minione lekcje">
        <LessonList
          lessons={past(lessons)}
          side="tutor"
          empty="Nie masz jeszcze minionych lekcji."
          actions={(lesson) => <LessonNotesLinks lesson={lesson} side="tutor" />}
        />
      </DashboardSection>
    </>
  )
}

/**
 * The Student Dashboard's booking sections: upcoming lessons, the Lesson
 * Requests the student sent with their status, and past lessons.
 */
export function StudentBookingSections({ user }: { user: User }) {
  const [version, setVersion] = useState(0)
  const requests = useLessonRequests(user.id, version)
  const lessons = useLessons(user.id, version)
  const series = useLessonSeries(user.id, version)
  const sent = requests?.filter((each) => each.studentId === user.id) ?? null

  return (
    <>
      <DashboardSection title="Nadchodzące lekcje">
        <LessonList
          lessons={upcoming(lessons)}
          side="student"
          empty="Nie masz jeszcze zaplanowanych lekcji."
        />
        <Link
          to={paths.findTutor}
          className="mt-2 inline-block text-primary underline-offset-4 hover:underline"
        >
          Znajdź korepetytora
        </Link>
      </DashboardSection>
      <DashboardSection title="Twoje prośby o lekcje">
        <LessonRequestList
          requests={sent}
          side="student"
          empty="Nie masz jeszcze żadnych próśb o lekcje."
          onAnswered={() => {
            setVersion((each) => each + 1)
          }}
        />
      </DashboardSection>
      <DashboardSection title="Twoje cykle lekcji">
        <LessonSeriesList
          series={series}
          side="student"
          empty="Nie masz jeszcze cykli lekcji. Cotygodniowy cykl zarezerwujesz na profilu korepetytora."
        />
      </DashboardSection>
      <DashboardSection title="Minione lekcje">
        <LessonList
          lessons={past(lessons)}
          side="student"
          empty="Tu pojawią się Twoje minione lekcje z notatkami i quizami."
          actions={(lesson) => <LessonNotesLinks lesson={lesson} side="student" />}
        />
      </DashboardSection>
    </>
  )
}
