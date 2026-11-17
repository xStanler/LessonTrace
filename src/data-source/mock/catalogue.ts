import type { Catalogue } from '@/domain/catalogue'

/** The fixed curated catalogue. Ids are URL-safe slugs used in search URLs. */
export const CATALOGUE: Catalogue = {
  subjects: [
    { id: 'matematyka', name: 'Matematyka' },
    { id: 'angielski', name: 'Angielski' },
    { id: 'polski', name: 'Język polski' },
    { id: 'niemiecki', name: 'Niemiecki' },
    { id: 'hiszpanski', name: 'Hiszpański' },
    { id: 'fizyka', name: 'Fizyka' },
    { id: 'chemia', name: 'Chemia' },
    { id: 'biologia', name: 'Biologia' },
    { id: 'historia', name: 'Historia' },
    { id: 'geografia', name: 'Geografia' },
    { id: 'informatyka', name: 'Informatyka' },
  ],
  levels: [
    { id: 'szkola-podstawowa', name: 'Szkoła podstawowa' },
    { id: 'e8', name: 'Egzamin ósmoklasisty (E8)' },
    { id: 'liceum', name: 'Liceum' },
    { id: 'matura', name: 'Matura' },
    { id: 'studia', name: 'Studia' },
    { id: 'olimpiada', name: 'Olimpiada / Konkursy' },
    { id: 'inne', name: 'Inne' },
  ],
}
