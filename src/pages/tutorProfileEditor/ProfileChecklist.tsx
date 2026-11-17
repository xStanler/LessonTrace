import { CheckCircle2, Circle } from 'lucide-react'
import type { ProfileCompleteness, ProfileItem } from '@/domain/profileCompleteness'
import { EditorSection } from './EditorSection'

const checklist: { item: ProfileItem; label: string }[] = [
  { item: 'photo', label: 'Zdjęcie' },
  { item: 'bio', label: 'Opis' },
  { item: 'offering', label: 'Co najmniej jedna oferta' },
  { item: 'availability', label: 'Co najmniej jedno okno dostępności' },
]

/** What still stops the tutor appearing in search. */
export function ProfileChecklist({ completeness }: { completeness: ProfileCompleteness }) {
  const complete = completeness.missing.length === 0
  const done = checklist.length - completeness.missing.length

  return (
    <EditorSection title="Kompletność profilu">
      <p className="text-sm text-muted-foreground">
        {complete
          ? 'Profil jest kompletny i widać go w wyszukiwarce.'
          : `Uzupełniono ${String(done)} z ${String(checklist.length)}. Uczniowie znajdą Cię w wyszukiwarce, gdy uzupełnisz wszystko.`}
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {checklist.map(({ item, label }) => {
          const missing = completeness.missing.includes(item)
          const Icon = missing ? Circle : CheckCircle2
          return (
            <li key={item} className="flex items-center gap-2 text-sm">
              <Icon
                aria-hidden
                className={
                  missing
                    ? 'size-4 shrink-0 text-muted-foreground'
                    : 'size-4 shrink-0 text-emerald-600 dark:text-emerald-400'
                }
              />
              <span className={missing ? undefined : 'text-muted-foreground'}>
                {label}: {missing ? 'brakuje' : 'gotowe'}
              </span>
            </li>
          )
        })}
      </ul>
    </EditorSection>
  )
}
