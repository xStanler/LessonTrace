import type { DomainErrorCode } from '@/domain/errors'

/**
 * The one place DomainError codes become Polish messages. Components show
 * these; the DataSource decides when they apply.
 */
export const errorMessages: Record<DomainErrorCode, string> = {
  'not-found': 'Nie znaleziono.',
  'not-logged-in': 'Zaloguj się, aby to zrobić.',
  'not-allowed-for-role': 'Ta czynność nie jest dostępna dla Twojej roli.',
  'slot-unavailable': 'Ten termin jest niedostępny.',
  'outside-booking-window': 'Ten termin jest poza oknem rezerwacji.',
  'not-eligible-to-review': 'Nie możesz jeszcze wystawić opinii temu korepetytorowi.',
  'name-required': 'Podaj imię i nazwisko.',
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
}

export function errorMessage(code: DomainErrorCode): string {
  return errorMessages[code]
}
