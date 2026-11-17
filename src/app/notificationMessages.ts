import type { NotificationType } from '@/domain/notifications'

/** The Polish text shown for each kind of Notification. */
export const notificationMessages: Record<NotificationType, string> = {
  welcome:
    'Witaj w LessonTrace! To wersja demonstracyjna: możesz przełączać się między użytkownikami i w każdej chwili przywrócić dane demonstracyjne.',
  'lesson-request-received':
    'Masz nową prośbę o lekcję. Znajdziesz ją w panelu korepetytora.',
}
