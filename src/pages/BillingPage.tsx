import { CreditCard, FileText } from 'lucide-react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { RequireRole } from '@/app/RequireRole'
import { PreviewNotice } from '@/components/PreviewNotice'
import { StatusPill } from '@/components/StatusPill'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * The tutor's plan, payment method and invoices. Nothing is billed in the
 * demo, so it shows the free plan and empty states rather than invented charges.
 */
export function BillingPage() {
  return (
    <RequireRole role="tutor" title="Subskrypcja i płatności">
      {() => (
        <div className="mt-2 grid max-w-4xl gap-5">
          <PreviewNotice>W wersji demonstracyjnej nie ma płatności: każdy korepetytor ma plan darmowy.</PreviewNotice>
          <section aria-labelledby="billing-plan" className="rounded-[22px] border bg-card p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="billing-plan" className="text-xl">Plan darmowy</h2>
              <StatusPill look={{ label: 'aktywny', tone: 'positive' }} />
            </div>
            <p className="mt-2 text-muted-foreground">
              Profil, wyszukiwarka, prośby o lekcje i kalendarz. Pro doda notatki AI, quizy, priorytet w wyszukiwarce i
              odznakę weryfikacji.
            </p>
            <Link to={paths.pricing} className={cn(buttonVariants({ variant: 'outline' }), 'mt-5')}>
              Porównaj plany
            </Link>
          </section>
          <div className="grid gap-5 md:grid-cols-2">
            <section aria-labelledby="billing-card" className="rounded-[22px] border bg-card p-6 sm:p-7">
              <h2 id="billing-card" className="text-xl">Metoda płatności</h2>
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed p-4 text-muted-foreground">
                <CreditCard className="size-5 shrink-0" aria-hidden />
                Brak zapisanej karty
              </div>
            </section>
            <section aria-labelledby="billing-invoices" className="rounded-[22px] border bg-card p-6 sm:p-7">
              <h2 id="billing-invoices" className="text-xl">Faktury</h2>
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed p-4 text-muted-foreground">
                <FileText className="size-5 shrink-0" aria-hidden />
                Faktury pojawią się po pierwszej płatności
              </div>
            </section>
          </div>
        </div>
      )}
    </RequireRole>
  )
}
