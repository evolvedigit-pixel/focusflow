"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Layers, Plus, Play, Loader2, Brain, X, Sparkles } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
import { createDeck, getDecks, type DeckStats } from "@/lib/flashcards"
import { getStudyProfile } from "@/lib/study"

export default function ReviserPage() {
  const router = useRouter()
  const [decks, setDecks] = useState<DeckStats[] | null>(null)
  const [subjects, setSubjects] = useState<string[]>([])
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState("")
  const [subject, setSubject] = useState("")
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    getDecks().then(setDecks)
    getStudyProfile().then(p => p && setSubjects(p.subjects))
  }, [])

  async function create() {
    if (!name.trim() || busy) return
    setBusy(true)
    const d = await createDeck(name, subject || null)
    setBusy(false)
    if (d) router.push(`/reviser/${d.id}`)
  }

  if (!decks) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>

  const totalDue = decks.reduce((a, d) => a + d.due, 0)
  const totalCards = decks.reduce((a, d) => a + d.total, 0)

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Réviser</h1>
          <p className="mt-1 text-sm text-white/65">Tes fiches reviennent juste avant que tu les oublies.</p>
        </div>
        <button onClick={() => setCreating(true)}
          className="flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-panel px-3 py-2 text-sm font-medium hover:border-[color-mix(in_srgb,var(--brand)_40%,transparent)]">
          <Plus className="h-4 w-4" /> Nouveau paquet
        </button>
      </div>

      {/* Action principale : les fiches du jour */}
      {totalCards > 0 && (
        <GlassCard className="relative overflow-hidden p-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-white/65">Aujourd'hui</p>
              <p className="text-3xl font-black" style={{ fontFamily: "var(--font-display)" }}>
                {totalDue === 0 ? "Tout est à jour" : `${totalDue} fiche${totalDue > 1 ? "s" : ""} à revoir`}
              </p>
              <p className="mt-1 text-sm text-white/65">
                {totalDue === 0 ? "Reviens demain, ou ajoute de nouvelles fiches." : `Environ ${Math.max(1, Math.round(totalDue * 8 / 60))} min · +2 XP par fiche`}
              </p>
            </div>
            {totalDue > 0 && (
              <Link href="/reviser/session"
                className="flex h-14 items-center gap-3 rounded-2xl bg-brand px-7 text-base font-bold text-on-brand shadow-[0_10px_36px_color-mix(in_srgb,var(--brand)_45%,transparent)] hover:bg-brand-hover">
                <Play className="h-5 w-5 fill-current" /> Commencer
              </Link>
            )}
          </div>
        </GlassCard>
      )}

      {creating && (
        <GlassCard className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Nouveau paquet</h2>
            <button onClick={() => setCreating(false)} aria-label="Fermer" className="text-white/65 hover:text-white"><X className="h-5 w-5" /></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto]">
            <input autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && create()}
              placeholder="Ex. : Révolution française, Vocabulaire anglais…" maxLength={60}
              className="rounded-xl border border-line bg-panel px-3 py-2.5 text-sm text-white placeholder:text-white/55 focus:outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--brand)_40%,transparent)]" />
            <select value={subject} onChange={e => setSubject(e.target.value)} aria-label="Matière"
              className="rounded-xl border border-line bg-panel px-3 py-2.5 text-sm text-white focus:outline-none">
              <option value="">Matière (facultatif)</option>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button onClick={create} disabled={!name.trim() || busy}
              className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-50">
              Créer
            </button>
          </div>
        </GlassCard>
      )}

      {decks.length === 0 && !creating ? (
        <GlassCard className="p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--brand)_14%,transparent)]">
            <Brain className="h-7 w-7 text-brand" />
          </div>
          <h2 className="text-xl font-bold">Retiens tes cours pour de bon</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-white/70">
            Écris une question au recto, la réponse au verso. Kanzen te la redemande au bon moment :
            le lendemain, puis 3 jours après, puis une semaine… C'est la méthode la plus efficace pour mémoriser.
          </p>
          <button onClick={() => setCreating(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 font-semibold text-on-brand hover:bg-brand-hover">
            <Plus className="h-4 w-4" /> Créer mon premier paquet
          </button>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-white/60">
            <Sparkles className="h-3.5 w-3.5" /> Astuce : tu pourras coller une liste entière d'un coup.
          </p>
        </GlassCard>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {decks.map((d, i) => {
            const pct = d.total ? Math.round((d.learned / d.total) * 100) : 0
            return (
              <motion.div key={d.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Link href={`/reviser/${d.id}`}
                  className="block rounded-2xl border border-line bg-panel p-5 backdrop-blur-xl transition-colors hover:border-[color-mix(in_srgb,var(--brand)_35%,transparent)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold">{d.name}</p>
                      <p className="text-xs text-white/60">{d.subject ?? "Sans matière"} · {d.total} fiche{d.total > 1 ? "s" : ""}</p>
                    </div>
                    {d.due > 0 ? (
                      <span className="flex-shrink-0 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-on-brand">{d.due} à revoir</span>
                    ) : (
                      <Layers className="h-5 w-5 flex-shrink-0 text-white/40" />
                    )}
                  </div>
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-white/60"><span>Maîtrisé</span><span>{pct} %</span></div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                      <div className="h-full rounded-full bg-[var(--gold)]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
