import type { RouteObject } from 'react-router'
import { FindTutorPage } from '@/pages/FindTutorPage'
import { LandingPage } from '@/pages/LandingPage'
import { LessonNotesPage } from '@/pages/LessonNotesPage'
import { LessonRoomPage } from '@/pages/LessonRoomPage'
import { LogInPage } from '@/pages/LogInPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { QuizPage } from '@/pages/QuizPage'
import { QuizResultPage } from '@/pages/QuizResultPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { SignUpPage } from '@/pages/SignUpPage'
import { TutorProfileEditorPage } from '@/pages/TutorProfileEditorPage'
import { StudentDashboardPage } from '@/pages/StudentDashboardPage'
import { TutorDashboardPage } from '@/pages/TutorDashboardPage'
import { TutorProfilePage } from '@/pages/TutorProfilePage'
import { EmailVerificationPage, PasswordResetPage } from '@/pages/AccountEmailPages'
import { BillingPage } from '@/pages/BillingPage'
import { EmailTemplatesPage } from '@/pages/EmailTemplatesPage'
import { LearningHistoryPage } from '@/pages/LearningHistoryPage'
import { ParentConsentPage, ParentViewPage } from '@/pages/ParentPages'
import { PricingPage } from '@/pages/PricingPage'
import { ServerErrorPage } from '@/pages/ServerErrorPage'
import { TutorCalendarPage } from '@/pages/TutorCalendarPage'
import { TutorOnboardingPage } from '@/pages/TutorOnboardingPage'
import { TutorStudentsPage } from '@/pages/TutorStudentsPage'
import { Layout } from './Layout'
import { paths } from './paths'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <ServerErrorPage />,
    children: [
      { path: paths.landing, element: <LandingPage /> },
      { path: paths.findTutor, element: <FindTutorPage /> },
      { path: paths.tutorProfile, element: <TutorProfilePage /> },
      { path: paths.logIn, element: <LogInPage /> },
      { path: paths.tutorDashboard, element: <TutorDashboardPage /> },
      { path: paths.studentDashboard, element: <StudentDashboardPage /> },
      { path: paths.signUp, element: <SignUpPage /> },
      { path: paths.settings, element: <SettingsPage /> },
      { path: paths.tutorProfileEditor, element: <TutorProfileEditorPage /> },
      { path: paths.lessonNotes, element: <LessonNotesPage /> },
      { path: paths.quiz, element: <QuizPage /> },
      { path: paths.quizResult, element: <QuizResultPage /> },
      { path: paths.lessonRoom, element: <LessonRoomPage /> },
      { path: paths.pricing, element: <PricingPage /> },
      { path: paths.learningHistory, element: <LearningHistoryPage /> },
      { path: paths.tutorCalendar, element: <TutorCalendarPage /> },
      { path: paths.tutorStudents, element: <TutorStudentsPage /> },
      { path: paths.tutorOnboarding, element: <TutorOnboardingPage /> },
      { path: paths.billing, element: <BillingPage /> },
      { path: paths.parentView, element: <ParentViewPage /> },
      { path: paths.parentConsent, element: <ParentConsentPage /> },
      { path: paths.emailVerification, element: <EmailVerificationPage /> },
      { path: paths.passwordReset, element: <PasswordResetPage /> },
      { path: paths.emailTemplates, element: <EmailTemplatesPage /> },
      { path: paths.serverError, element: <ServerErrorPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
