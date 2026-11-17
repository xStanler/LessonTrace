import type { NotificationType } from '@/domain/notifications'

/** The Polish text shown for each kind of Notification. */
export const notificationMessages: Record<NotificationType, string> = {
  welcome:
    'Witaj w LessonTrace! To wersja demonstracyjna: możesz przełączać się między użytkownikami i w każdej chwili przywrócić dane demonstracyjne.',
  'lesson-request-received':
    'Masz nową prośbę o lekcję. Znajdziesz ją w panelu korepetytora.',
  'lesson-request-approved':
    'Korepetytor zaakceptował Twoją prośbę o lekcję. Lekcja jest w Twoim grafiku.',
  'lesson-request-declined':
    'Korepetytor odrzucił Twoją prośbę o lekcję. Szczegóły znajdziesz w panelu ucznia.',
  'lesson-request-auto-declined':
    'Wybrany przez Ciebie termin zajął już inny uczeń, więc Twoja prośba o lekcję została odrzucona. Wybierz inny termin.',
  'reschedule-proposed':
    'Otrzymałeś propozycję zmiany terminu lekcji. Odpowiedz na nią w swoim panelu.',
  'reschedule-accepted':
    'Twoja propozycja zmiany terminu została przyjęta. Lekcja ma nowy termin w grafiku.',
  'reschedule-declined':
    'Twoja propozycja zmiany terminu została odrzucona. Lekcja zostaje w dotychczasowym terminie.',
}
