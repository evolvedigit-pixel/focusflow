import Link from "next/link"
import { ArrowLeft, Sparkles } from "lucide-react"

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen px-6 py-16" style={{ background: "#09090b" }}>
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="mb-12 inline-flex items-center gap-2 text-sm text-white/50 hover:text-white transition-colors">
          <ArrowLeft className="h-4 w-4" /> Retour à l&apos;accueil
        </Link>
        <div className="mb-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: "linear-gradient(135deg,#7c3aed,#6366f1)" }}>
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <h1 className="text-3xl font-black text-white sm:text-4xl" style={{ fontFamily: "var(--font-sora),sans-serif" }}>{title}</h1>
        </div>
        <p className="mb-10 text-sm text-white/40">Dernière mise à jour : {updated}</p>
        <div className="space-y-8 text-white/70 leading-relaxed [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-white [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6 [&_a]:text-purple-300 [&_a]:underline">
          {children}
        </div>
      </div>
    </div>
  )
}
