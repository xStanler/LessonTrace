import type { NotificationType } from '@/domain/notifications'
import { FREE_CANCELLATION_DAYS } from '@/domain/policy'
import { formatDays } from './format'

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
  'lesson-cancelled':
    'Jedna z Twoich lekcji została odwołana. Szczegóły znajdziesz w swoim panelu.',
  'lesson-late-cancelled':
    `Korepetytor odwołał lekcję mniej niż ${formatDays(FREE_CANCELLATION_DAYS)} przed jej rozpoczęciem. Szczegóły znajdziesz w panelu ucznia.`,
  'late-cancellation-requested':
    `Uczeń prosi o odwołanie lekcji, która zaczyna się za mniej niż ${formatDays(FREE_CANCELLATION_DAYS)}. Odpowiedz w panelu korepetytora.`,
  'late-cancellation-approved':
    'Korepetytor zgodził się odwołać lekcję. Nie ma jej już w Twoim grafiku.',
  'late-cancellation-declined':
    'Korepetytor nie zgodził się odwołać lekcji, więc pozostaje ona w grafiku. Szczegóły znajdziesz w panelu ucznia.',
  'late-cancellation-lapsed':
    'Prośba o odwołanie lekcji wygasła bez odpowiedzi, bo lekcja się rozpoczęła. Lekcja pozostała w grafiku.',
  'lesson-series-cancelled':
    `Jeden z Twoich cykli lekcji został zakończony. Jego lekcje za więcej niż ${formatDays(FREE_CANCELLATION_DAYS)} zniknęły z grafiku.`,
  'lesson-marked-no-show':
    'Korepetytor oznaczył Twoją lekcję jako nieobecność ucznia.',
  'lesson-request-withdrawn': 'Uczeń wycofał prośbę o lekcję.',
  'lesson-request-expired':
    'Prośba o lekcję wygasła, bo nikt na nią nie odpowiedział na czas. Szczegóły znajdziesz w panelu.',
  'counter-proposal-received':
    'Korepetytor zaproponował inny termin lekcji. Przyjmij go lub odrzuć w panelu ucznia.',
  'counter-proposal-accepted':
    'Uczeń przyjął Twoją propozycję terminu. Lekcja jest w Twoim grafiku.',
  'counter-proposal-declined':
    'Uczeń odrzucił Twoją propozycję terminu. Zaakceptuj albo odrzuć pierwotny termin w panelu korepetytora.',
  'reschedule-proposed':
    'Otrzymałeś propozycję zmiany terminu lekcji. Odpowiedz na nią w swoim panelu.',
  'reschedule-accepted':
    'Twoja propozycja zmiany terminu została przyjęta. Lekcja ma nowy termin w grafiku.',
  'reschedule-declined':
    'Twoja propozycja zmiany terminu została odrzucona. Lekcja zostaje w dotychczasowym terminie.',
  'reschedule-lapsed':
    'Propozycja zmiany terminu wygasła bez odpowiedzi. Lekcja zostaje w dotychczasowym terminie.',
}
