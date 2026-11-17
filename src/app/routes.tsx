import type { RouteObject } from 'react-router'
import { FindTutorPage } from '@/pages/FindTutorPage'
import { LandingPage } from '@/pages/LandingPage'
import { LessonNotesPage } from '@/pages/LessonNotesPage'
import { LessonRoomPage } from '@/pages/LessonRoomPage'
import { LogInAsPage } from '@/pages/LogInAsPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { QuizPage } from '@/pages/QuizPage'
import { QuizResultPage } from '@/pages/QuizResultPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SignUpPage } from '@/pages/SignUpPage'
import { TutorProfileEditorPage } from '@/pages/TutorProfileEditorPage'
import { StudentDashboardPage } from '@/pages/StudentDashboardPage'
import { TutorDashboardPage } from '@/pages/TutorDashboardPage'
import { TutorProfilePage } from '@/pages/TutorProfilePage'
import { Layout } from './Layout'
import { paths } from './paths'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: paths.landing, element: <LandingPage /> },
      { path: paths.findTutor, element: <FindTutorPage /> },
      { path: paths.tutorProfile, element: <TutorProfilePage /> },
      { path: paths.logInAs, element: <LogInAsPage /> },
      { path: paths.tutorDashboard, element: <TutorDashboardPage /> },
      { path: paths.studentDashboard, element: <StudentDashboardPage /> },
      { path: paths.signUp, element: <SignUpPage /> },
      { path: paths.settings, element: <SettingsPage /> },
      { path: paths.tutorProfileEditor, element: <TutorProfileEditorPage /> },
      { path: paths.lessonNotes, element: <LessonNotesPage /> },
      { path: paths.quiz, element: <QuizPage /> },
      { path: paths.quizResult, element: <QuizResultPage /> },
      { path: paths.lessonRoom, element: <LessonRoomPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
