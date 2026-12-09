import { PASSWORD_MIN_LENGTH } from '@/domain/accounts'
import type { DomainErrorCode } from '@/domain/errors'
import {
  BOOKING_HORIZON_WEEKS,
  FREE_CANCELLATION_DAYS,
  MINIMUM_NOTICE_DAYS,
  NO_SHOW_AFTER_START_MINUTES,
  NO_SHOW_UNTIL_HOURS_AFTER_END,
} from '@/domain/policy'
import { formatDays, formatHours, formatMinutes, formatWeeks } from './format'

/** The Polish text shown when a DataSource operation refuses a request. */
export const domainErrorMessages: Record<DomainErrorCode, string> = {
  'not-found': 'Nie znaleźliśmy tego, czego szukasz. Odśwież stronę i spróbuj ponownie.',
  'not-logged-in': 'Zaloguj się, aby to zrobić.',
  'not-allowed-for-role': 'Ta czynność nie jest dostępna dla Twojego konta.',
  'slot-unavailable': 'Ten termin nie jest już dostępny. Wybierz inny.',
  'outside-booking-window':
    `Prośbę o lekcję można wysłać najwcześniej ${formatDays(MINIMUM_NOTICE_DAYS)} i najpóźniej ${formatWeeks(BOOKING_HORIZON_WEEKS)} przed lekcją.`,
  'invalid-lesson-request':
    'Ta oferta nie obejmuje wybranego poziomu lub długości lekcji. Sprawdź wybór i spróbuj ponownie.',
  'invalid-series-end-date':
    'Podaj poprawną datę zakończenia cyklu, nie wcześniejszą niż pierwsza lekcja.',
  'lesson-request-not-pending':
    'Ta prośba o lekcję ma już odpowiedź. Odśwież stronę, aby zobaczyć jej status.',
  'lesson-request-not-countered':
    'Ta propozycja terminu nie czeka już na odpowiedź. Odśwież stronę, aby zobaczyć status prośby.',
  'not-eligible-to-review': 'Opinię możesz wystawić po zakończonej lekcji z tym korepetytorem.',
  'invalid-review-stars': 'Wybierz ocenę od 1 do 5 gwiazdek.',
  'lesson-not-scheduled':
    'Ta lekcja się już odbyła albo została odwołana, więc jej pokój jest zamknięty.',
  'lesson-not-cancellable':
    'Tej lekcji nie można już odwołać: rozpoczęła się albo została odwołana. Odśwież stronę.',
  'late-cancellation-needs-request':
    `Lekcja zaczyna się za mniej niż ${formatDays(FREE_CANCELLATION_DAYS)}. Możesz poprosić korepetytora o jej odwołanie.`,
  'cancellation-not-late':
    `Do lekcji zostało więcej niż ${formatDays(FREE_CANCELLATION_DAYS)}, więc możesz ją po prostu odwołać.`,
  'late-cancellation-already-requested':
    'Prośba o odwołanie tej lekcji czeka już na odpowiedź korepetytora.',
  'late-cancellation-request-not-pending':
    'Ta prośba o odwołanie ma już odpowiedź albo wygasła, bo lekcja się rozpoczęła. Odśwież stronę.',
  'lesson-series-not-active': 'Ten cykl lekcji został już zakończony. Odśwież stronę.',
  'no-show-too-early':
    `Nieobecność ucznia możesz oznaczyć najwcześniej ${formatMinutes(NO_SHOW_AFTER_START_MINUTES)} po rozpoczęciu lekcji.`,
  'no-show-window-closed':
    `Nieobecność ucznia możesz oznaczyć najpóźniej ${formatHours(NO_SHOW_UNTIL_HOURS_AFTER_END)} po zakończeniu lekcji.`,
  'no-show-after-quiz':
    'Uczeń rozwiązał już quiz z tej lekcji, więc nie możesz oznaczyć jego nieobecności.',
  'outside-reschedule-window':
    `Nowy termin musi przypadać w przyszłości, najpóźniej ${formatWeeks(BOOKING_HORIZON_WEEKS)} od dziś.`,
  'reschedule-proposal-already-pending':
    'Propozycja zmiany terminu tej lekcji czeka już na odpowiedź.',
  'reschedule-proposal-not-pending':
    'Ta propozycja zmiany terminu ma już odpowiedź albo wygasła. Odśwież stronę, aby zobaczyć jej status.',
  'name-required':'Podaj imię i nazwisko.',
  'email-invalid': 'Podaj poprawny adres e-mail, np. jan.kowalski@example.com.',
  'email-taken': 'Konto z tym adresem e-mail już istnieje. Zaloguj się albo użyj innego adresu.',
  'password-too-short': `Hasło musi mieć co najmniej ${String(PASSWORD_MIN_LENGTH)} znaków.`,
  'invalid-credentials': 'Nieprawidłowy e-mail lub hasło.',
  'wrong-current-password': 'Obecne hasło jest nieprawidłowe.',
  'file-too-large': 'Plik jest za duży. Wybierz mniejszy (do ok. 700 KB).',
  'not-in-catalogue': 'Wybierz przedmiot i poziomy z listy.',
  'offering-needs-level': 'Wybierz co najmniej jeden poziom.',
  'offering-needs-length': 'Wybierz co najmniej jedną długość lekcji.',
  'invalid-lesson-length': 'Lekcja może trwać 45, 60, 90 lub 120 minut.',
  'hourly-rate-not-positive': 'Podaj stawkę godzinową większą od zera.',
  'certificate-needs-name': 'Podaj nazwę certyfikatu.',
  'certificate-needs-issuer': 'Podaj, kto wydał certyfikat.',
  'invalid-certificate-year': 'Podaj rok uzyskania, nie późniejszy niż bieżący.',
  'invalid-availability-window':
    'Podaj poprawne godziny: okno musi kończyć się później, niż się zaczyna.',
  'availability-windows-overlap': 'To okno nachodzi na inne okno dostępności w tym dniu.',
  'quiz-answers-incomplete': 'Odpowiedz na wszystkie pytania, zanim wyślesz quiz.',
  'quiz-already-taken': 'Ten quiz został już rozwiązany. Odśwież stronę, aby zobaczyć wynik.',
}
