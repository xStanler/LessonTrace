import { Check, Highlighter, Minus } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const free = ['Profil z ofertami i certyfikatami', 'Miejsce w wyszukiwarce', 'Prośby, kontrpropozycje i cykle lekcji', 'Pokój lekcji z wideo']
const pro = [
  { text: 'Wszystko z planu darmowego' },
  { text: 'Nagrane lekcje z notatkami AI', ai: true },
  { text: 'Quiz po lekcji i wyniki uczniów', ai: true },
  { text: 'Wyższa pozycja w wyszukiwarce' },
  { text: 'Odznaka „Zweryfikowany”' },
]
const comparison: { feature: string; free: boolean | string; pro: boolean | string; ai?: boolean }[] = [
  { feature: 'Profil, oferty, certyfikaty', free: true, pro: true },
  { feature: 'Wyszukiwarka', free: 'Standard', pro: 'Priorytet' },
  { feature: 'Prośby, kontrpropozycje, cykle', free: true, pro: true },
  { feature: 'Pokój lekcji 1:1', free: true, pro: true },
  { feature: 'Nagrane lekcje i notatki AI', free: false, pro: true, ai: true },
  { feature: 'Quiz i wynik quizu', free: false, pro: true, ai: true },
  { feature: 'Odznaka „Zweryfikowany”', free: false, pro: true },
]
const questions = [
  ['Czy LessonTrace pobiera prowizję od lekcji?', 'Nie. Uczniowie płacą Ci bezpośrednio, poza platformą. Stawki na profilu są informacyjne.'],
  ['Co, jeśli uczeń nie zgodzi się na nagrywanie?', 'Lekcja odbywa się normalnie i w tej samej cenie, tylko bez notatek i quizu.'],
  ['Czy mogę zrezygnować z Pro w dowolnym momencie?', 'Tak. Plan działa do końca opłaconego miesiąca, a dotychczasowe notatki zostają.'],
  ['Jak zdobyć odznakę „Zweryfikowany”?', 'Dodaj certyfikaty w profilu. Sprawdzimy je i oznaczymy profil odznaką.'],
]

function Cell({ value }: { value: boolean | string }) {
  if (typeof value === 'string') return <>{value}</>
  return value ? <Check className="mx-auto size-4 text-success" aria-label="tak" /> : <Minus className="mx-auto size-4 text-muted-foreground" aria-label="nie" />
}

/** Plans for tutors. Students always use LessonTrace for free. */
export function PricingPage() {
  return (
    <div className="mx-auto max-w-304 px-4 py-14 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-sm font-semibold text-primary">Dla korepetytorów</p>
        <h1 className="mt-3 text-[40px] leading-[1.05] tracking-[-0.025em] text-balance sm:text-[60px]">
          Zacznij za darmo. Notatki AI, gdy będziesz gotowy
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
          Uczniowie korzystają bezpłatnie. Ty płacisz tylko za plan Pro, a za lekcje uczniowie płacą Ci bezpośrednio.
        </p>
      </div>

      <div className="mx-auto mt-14 grid max-w-4xl gap-5 md:grid-cols-2">
        <section aria-labelledby="plan-free" className="grid content-start gap-5 rounded-[24px] border bg-card p-7">
          <h2 id="plan-free" className="text-2xl">Darmowy</h2>
          <p className="font-heading text-5xl font-semibold tabular-nums">
            0 zł <span className="font-sans text-base font-normal text-muted-foreground">/ miesiąc</span>
          </p>
          <p className="text-muted-foreground">Wszystko, żeby uczniowie Cię znaleźli i umówili lekcję.</p>
          <ul className="grid gap-2.5">
            {free.map((each) => (
              <li key={each} className="flex gap-2.5">
                <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                {each}
              </li>
            ))}
          </ul>
          <Link to={paths.signUp} className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'mt-2 w-full')}>
            Załóż profil za darmo
          </Link>
        </section>
        <section aria-labelledby="plan-pro" className="relative grid content-start gap-5 rounded-[24px] border-2 border-primary bg-card p-7 shadow-card">
          <h2 id="plan-pro" className="text-2xl">Pro</h2>
          <p className="font-heading text-3xl font-semibold">Cena wkrótce</p>
          <p className="text-muted-foreground">Każda nagrana lekcja kończy się notatkami i quizem, dla Ciebie i ucznia.</p>
          <ul className="grid gap-2.5">
            {pro.map((each) => (
              <li key={each.text} className={cn('flex gap-2.5', each.ai && 'font-semibold')}>
                {each.ai ? (
                  <Highlighter className="mt-0.5 size-4 shrink-0 text-ai-text" aria-hidden />
                ) : (
                  <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                )}
                {each.text}
              </li>
            ))}
          </ul>
          <Link to={paths.signUp} className={cn(buttonVariants({ size: 'lg' }), 'mt-2 w-full')}>
            Zacznij od darmowego
          </Link>
        </section>
      </div>

      <section aria-labelledby="compare" className="mt-24">
        <h2 id="compare" className="text-[32px]">Porównanie planów</h2>
        <div className="mt-6 overflow-x-auto rounded-[22px] border bg-card">
          <table className="w-full min-w-[560px] text-[15px]">
            <thead>
              <tr className="border-b text-left text-[13px] text-muted-foreground">
                <th className="px-5 py-3.5 font-medium">Funkcja</th>
                <th className="w-40 px-5 py-3.5 text-center font-semibold text-foreground">Darmowy</th>
                <th className="w-40 px-5 py-3.5 text-center font-semibold text-primary">Pro</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row.feature} className={cn('border-b last:border-b-0', row.ai && 'bg-ai-soft font-semibold')}>
                  <td className="px-5 py-3.5">{row.feature}</td>
                  <td className="px-5 py-3.5 text-center"><Cell value={row.free} /></td>
                  <td className="px-5 py-3.5 text-center"><Cell value={row.pro} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="faq" className="mt-24 max-w-3xl">
        <h2 id="faq" className="text-[32px]">Częste pytania</h2>
        <div className="mt-6 grid gap-3">
          {questions.map(([question, answer]) => (
            <details key={question} className="group rounded-2xl border bg-card px-5 open:pb-4">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {question}
                <span aria-hidden className="text-xl text-muted-foreground transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p className="text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  )
}
