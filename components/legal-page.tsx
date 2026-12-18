import Link from "next/link"
import { Logo } from "@/components/logo"
import { ArrowLeft } from "lucide-react"

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen px-4 py-6 sm:px-8">
      <a href="#texte" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:font-bold">Aller au texte</a>
      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" aria-label="StudySeal, accueil" className="kz-btn"><Logo size={30} /></Link>
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-ink-2 hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Accueil
          </Link>
        </header>
        <main id="texte" tabIndex={-1} className="outline-none mt-14 rounded-2xl border border-line bg-surface p-6 sm:p-10">
          <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] text-ink">{title}</h1>
          <p className="mt-3 text-sm text-ink-2">Dernière mise à jour : {updated}</p>
          <div className="mt-10 space-y-8 leading-relaxed text-ink-2 [&_a]:font-bold [&_a]:text-brand [&_a]:underline [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
