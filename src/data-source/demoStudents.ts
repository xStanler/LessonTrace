import type { Notification } from '@/domain/notifications'
import type { User } from '@/domain/tutors'
import { initialsAvatar } from './initialsAvatar'

function demoStudent(slug: string, name: string, recordingConsent = true): User {
  return {
    id: `student-${slug}`,
    name,
    photoUrl: initialsAvatar(name),
    roles: ['student'],
    recordingConsent,
  }
}

/** The demo Students. Kacper has no Recording Consent, to show the warnings. */
export const DEMO_STUDENTS: User[] = [
  demoStudent('julia-zielinska', 'Julia Zielińska'),
  demoStudent('kacper-szymanski', 'Kacper Szymański', false),
  demoStudent('aleksandra-mazur', 'Aleksandra Mazur'),
]

const TEN_MINUTES = 10 * 60 * 1000

/** One unread welcome Notification per demo user, sent shortly before now. */
export function demoWelcomeNotifications(users: User[], nowIso: string): Notification[] {
  const createdAt = new Date(new Date(nowIso).getTime() - TEN_MINUTES).toISOString()
  return users.map((user) => ({
    id: `welcome-${user.id}`,
    recipientId: user.id,
    type: 'welcome',
    createdAt,
    read: false,
  }))
}
