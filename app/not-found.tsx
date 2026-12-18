import Link from "next/link"
import { Logo } from "@/components/logo"
import { ArrowRight } from "lucide-react"

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col px-4 py-6 sm:px-8">
      <Link href="/" aria-label="StudySeal, accueil" className="kz-btn self-start"><Logo size={30} /></Link>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center" data-enter>
        <p className="font-mono text-sm font-bold text-brand">Erreur 404</p>
        <h1 className="mt-3 font-display text-[clamp(2.5rem,7vw,4.5rem)] font-extrabold leading-[0.98] tracking-[-0.035em] text-ink">
          Cette page n&apos;a jamais poussé.
        </h1>
        <p className="mt-5 text-lg text-ink-2">Le lien est peut-être ancien, ou mal recopié. Ton jardin, lui, est toujours là.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/dashboard" className="kz-btn inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 font-bold text-on-brand hover:bg-brand-hover">
            Revenir à ma journée <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/" className="kz-btn inline-flex h-12 items-center justify-center rounded-xl border border-line-strong bg-surface px-6 font-bold text-ink hover:border-ink">
            Page d&apos;accueil
          </Link>
        </div>
      </main>
    </div>
  )
}
