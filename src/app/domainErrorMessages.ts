import type { DomainErrorCode } from '@/domain/errors'

/** The Polish text shown when a DataSource operation refuses a request. */
export const domainErrorMessages: Record<DomainErrorCode, string> = {
  'not-found': 'Nie znaleźliśmy tego, czego szukasz. Odśwież stronę i spróbuj ponownie.',
  'not-logged-in': 'Zaloguj się, aby to zrobić.',
  'not-allowed-for-role': 'Ta czynność nie jest dostępna dla Twojego konta.',
  'slot-unavailable': 'Ten termin nie jest już dostępny. Wybierz inny.',
  'outside-booking-window':
    'Prośbę o lekcję można wysłać najwcześniej 3 dni i najpóźniej 8 tygodni przed lekcją.',
  'invalid-lesson-request':
    'Ta oferta nie obejmuje wybranego poziomu lub długości lekcji. Sprawdź wybór i spróbuj ponownie.',
  'lesson-request-not-pending':
    'Ta prośba o lekcję ma już odpowiedź. Odśwież stronę, aby zobaczyć jej status.',
  'not-eligible-to-review': 'Opinię możesz wystawić po zakończonej lekcji z tym korepetytorem.',
}
