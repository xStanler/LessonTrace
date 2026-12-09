import type { ReactNode } from 'react'
import { LogoMark } from '@/components/Logo'

/** The e-mails LessonTrace sends, as a reference for the full product. 600 px, one column. */
export function EmailTemplatesPage() {
  return (
    <div className="mx-auto max-w-304 px-4 py-10 sm:px-8">
      <h1 className="text-[32px] leading-tight tracking-[-0.02em] sm:text-[44px]">Szablony e-maili</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Szerokość 600 px, jedna kolumna, przycisk co najmniej 48 px wysokości. Tak będą wyglądać powiadomienia w pełnej
        wersji LessonTrace.
      </p>
      <div className="mt-10 grid gap-10 xl:grid-cols-2">
        <Email subject="Nowa prośba o lekcję: Kacper Majewski, czw 17.12, 16:00" to="korepetytor">
          <h2 className="text-2xl">Kacper prosi o lekcję</h2>
          <p className="mt-2 font-semibold">Matematyka · Matura · 60 min</p>
          <p className="text-muted-foreground">czwartek, 17 grudnia 2026, 16:00–17:00</p>
          <blockquote className="mt-4 rounded-lg bg-muted px-4 py-3">„Potrzebuję powtórki z ciągów przed próbną maturą.”</blockquote>
          <p className="mt-4 text-sm text-muted-foreground">Masz 48 godzin na odpowiedź.</p>
          <Cta>Odpowiedz na prośbę</Cta>
        </Email>
        <Email subject="Anna Kowalska zaakceptowała Twoją prośbę" to="uczeń">
          <h2 className="text-2xl">Lekcja zaplanowana</h2>
          <p className="mt-2 font-semibold">Matematyka · Matura z Anną Kowalską</p>
          <p className="text-muted-foreground">co wtorek, 17:00–18:00 · od 15 grudnia · do odwołania</p>
          <p className="mt-4 text-sm">Nagrywana: po każdej lekcji notatki i quiz.</p>
          <Cta>Zobacz w panelu</Cta>
        </Email>
        <Email subject="Za godzinę: matematyka z Anną Kowalską" to="uczeń">
          <h2 className="text-2xl">Lekcja dziś o 17:00</h2>
          <p className="mt-2 font-semibold">Anna Kowalska · Matematyka · Matura · 60 min</p>
          <p className="mt-4 text-sm text-muted-foreground">
            Pokój otworzy się 10 minut przed startem. Sprawdź kamerę i mikrofon wcześniej.
          </p>
          <Cta>Dołącz do lekcji</Cta>
        </Email>
        <Email subject="Notatki z lekcji są gotowe: funkcja kwadratowa" to="uczeń">
          <h2 className="text-2xl">Notatki z lekcji</h2>
          <p className="mt-2 font-semibold">Funkcja kwadratowa: postać kanoniczna i wierzchołek</p>
          <ul className="mt-4 grid list-disc gap-1 rounded-lg bg-ai-soft py-3 pr-4 pl-8 text-sm">
            <li>Postać kanoniczna: a(x − p)² + q</li>
            <li>Uwaga na znak przy odczycie p</li>
            <li>Zadanie domowe: zad. 4–7, str. 112</li>
          </ul>
          <Cta>Otwórz notatki</Cta>
          <p className="mt-4 text-xs text-muted-foreground">Notatki przygotowała AI na podstawie nagrania lekcji.</p>
        </Email>
      </div>
    </div>
  )
}

function Email({ subject, to, children }: { subject: string; to: string; children: ReactNode }) {
  return (
    <section aria-label={subject} className="grid gap-3">
      <p className="text-sm">
        <span className="text-muted-foreground">Temat: </span>
        <span className="font-semibold">{subject}</span>
        <span className="block text-[13px] text-muted-foreground">{`Do: ${to}`}</span>
      </p>
      <div className="max-w-[600px] rounded-2xl border bg-card shadow-card">
        <div className="flex items-center gap-2 border-b px-8 py-5 font-heading font-semibold">
          <LogoMark />
          LessonTrace
        </div>
        <div className="px-8 py-7">{children}</div>
        <p className="border-t px-8 py-4 text-xs text-muted-foreground">LessonTrace · Ustawienia powiadomień · Wypisz się</p>
      </div>
    </section>
  )
}

function Cta({ children }: { children: ReactNode }) {
  return (
    <span className="mt-6 inline-flex h-12 items-center rounded-[10px] bg-primary px-6 font-semibold text-primary-foreground">
      {children}
    </span>
  )
}
