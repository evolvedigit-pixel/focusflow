"use client"

import { Suspense, useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { X, Loader2, Trophy, RotateCcw } from "lucide-react"
import { announceReviewXp, getCards, getDueCards, intervalLabel, reviewCard, type Card, type Grade } from "@/lib/flashcards"
import type { XpResult } from "@/lib/xp"

// Même règle que le serveur, pour afficher la prochaine date sous chaque bouton
function nextInterval(c: Card, g: Grade) {
  const ease = Number(c.ease) || 2.5
  if (g === 0) return 0
  if (g === 1) return Math.max(1, Math.round(Math.max(c.interval_days, 1) * 1.2))
  if (g === 2) return c.reps === 0 ? 1 : c.reps === 1 ? 3 : Math.round(c.interval_days * ease)
  return c.reps === 0 ? 4 : Math.round(Math.max(c.interval_days, 1) * ease * 1.3)
}

const GRADES: { g: Grade; label: string; key: string; cls: string }[] = [
  { g: 0, label: "À revoir", key: "1", cls: "border-red-400/40 text-red-300 hover:bg-red-400/10" },
  { g: 1, label: "Difficile", key: "2", cls: "border-line text-white/85 hover:bg-white/[0.06]" },
  { g: 2, label: "Bien", key: "3", cls: "border-[color-mix(in_srgb,var(--brand)_45%,transparent)] text-white hover:bg-[color-mix(in_srgb,var(--brand)_14%,transparent)]" },
  { g: 3, label: "Facile", key: "4", cls: "border-[color-mix(in_srgb,var(--gold)_45%,transparent)] text-gold hover:bg-[color-mix(in_srgb,var(--gold)_12%,transparent)]" },
]

function Session() {
  const params = useSearchParams()
  const deck = params.get("deck") ?? undefined
  const all = params.get("tout") === "1"
  const mini = params.get("juste") === "5" // « Juste 5 minutes » : 5 fiches, puis « on continue ? »
  const [queue, setQueue] = useState<Card[] | null>(null)
  const [total, setTotal] = useState(0)
  const [shown, setShown] = useState(false)
  const [done, setDone] = useState(0)
  const [again, setAgain] = useState(0)
  const [xp, setXp] = useState(0)
  const [last, setLast] = useState<XpResult | null>(null)
  const [levelTo, setLevelTo] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    const load = all && deck ? getCards(deck) : getDueCards(deck)
    load.then(cards => {
      const shuffled = [...cards].sort(() => Math.random() - 0.5)
      const picked = mini ? shuffled.slice(0, 5) : shuffled
      setQueue(picked); setTotal(picked.length)
      setRemaining(Math.max(0, cards.length - picked.length))
    })
  }, [deck, all, mini])

  const finished = queue !== null && queue.length === 0
  useEffect(() => { if (finished) announceReviewXp(xp, last, levelTo) }, [finished]) // eslint-disable-line react-hooks/exhaustive-deps

  const grade = useCallback(async (g: Grade) => {
    if (!queue?.length || busy) return
    const card = queue[0]
    setBusy(true)
    const r = await reviewCard(card.id, g)
    setBusy(false)
    if (r) {
      if (r.awarded > 0) { setXp(x => x + r.awarded); setLast(r) }
      if (r.leveled_up && r.level) setLevelTo(r.level)
    }
    setShown(false)
    if (g === 0) {
      setAgain(a => a + 1)
      setQueue(q => q ? [...q.slice(1), { ...card, reps: 0, interval_days: 0 }] : q)
    } else {
      setDone(d => d + 1)
      setQueue(q => q ? q.slice(1) : q)
    }
  }, [queue, busy])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (!shown && (e.key === " " || e.key === "Enter")) { e.preventDefault(); setShown(true); return }
      if (shown && ["1", "2", "3", "4"].includes(e.key)) grade((Number(e.key) - 1) as Grade)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [shown, grade])

  const back = deck ? `/reviser/${deck}` : "/reviser"

  if (!queue) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>

  if (total === 0) return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 text-center">
      <p className="text-2xl font-bold">Rien à revoir pour l'instant</p>
      <p className="text-white/65">Toutes tes fiches sont à jour. Reviens demain !</p>
      <Link href={back} className="mt-2 rounded-xl bg-brand px-5 py-3 font-semibold text-on-brand">Retour</Link>
    </div>
  )

  if (finished && mini) return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
      className="mx-auto flex min-h-[60vh] max-w-sm flex-col items-center justify-center gap-3 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-brand">C'est fait</p>
      <h1 className="text-3xl font-black">Le plus dur est passé.</h1>
      <p className="text-white/75">{done} fiche{done > 1 ? "s" : ""} revue{done > 1 ? "s" : ""}{xp > 0 && <> · <b className="text-gold">+{xp} XP</b></>}. On continue un peu ?</p>
      <div className="mt-3 w-full space-y-2">
        {remaining > 0 && (
          <a href="/reviser/session?juste=5" className="block w-full rounded-xl bg-brand py-3 font-semibold text-on-brand">5 fiches de plus</a>
        )}
        {remaining > 5 && (
          <a href="/reviser/session" className="block w-full rounded-xl border border-line bg-panel py-3 font-semibold text-white">Toutes mes fiches du jour ({remaining})</a>
        )}
        <Link href="/dashboard" className="block w-full py-2 text-sm font-semibold text-white/60 hover:text-white">
          {remaining > 0 ? "J'arrête là pour aujourd'hui" : "Toutes tes fiches sont à jour. Retour"}
        </Link>
      </div>
    </motion.div>
  )

  if (finished) return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
      className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--gold)_16%,transparent)]">
        <Trophy className="h-8 w-8 text-gold" />
      </div>
      <h1 className="text-3xl font-black">Séance terminée</h1>
      <p className="text-white/75">
        {done} fiche{done > 1 ? "s" : ""} révisée{done > 1 ? "s" : ""}
        {again > 0 && <> · {again} reprise{again > 1 ? "s" : ""} en cours de route</>}
      </p>
      {xp > 0 && <p className="text-lg font-bold text-gold">+{xp} XP</p>}
      <p className="text-sm text-white/60">Kanzen te les reproposera au bon moment.</p>
      <div className="mt-2 flex gap-3">
        <Link href={back} className="rounded-xl border border-line bg-panel px-5 py-3 font-semibold">Mes fiches</Link>
        <Link href="/dashboard" className="rounded-xl bg-brand px-5 py-3 font-semibold text-on-brand">Aujourd'hui</Link>
      </div>
    </motion.div>
  )

  const card = queue[0]
  const progress = total ? Math.min(100, (done / total) * 100) : 0

  return (
    <div className="mx-auto flex min-h-[calc(100vh-10rem)] max-w-2xl flex-col">
      <div className="mb-6 flex items-center gap-4">
        <Link href={back} aria-label="Quitter la séance" className="rounded-lg p-1.5 text-white/65 hover:bg-white/5 hover:text-white"><X className="h-5 w-5" /></Link>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div className="h-full rounded-full bg-brand" animate={{ width: `${progress}%` }} />
        </div>
        <span className="text-sm tabular-nums text-white/70">{done}/{total}</span>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.button key={card.id + String(card.reps) + queue.length}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.22 }}
            onClick={() => setShown(true)} disabled={shown}
            className="w-full rounded-3xl border border-line bg-panel p-8 text-left shadow-[0_24px_60px_rgba(80,30,60,0.12)] backdrop-blur-xl sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/55">Question</p>
            <p className="mt-3 whitespace-pre-wrap break-words text-2xl font-semibold leading-snug sm:text-3xl">{card.front}</p>
            {shown ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 border-t border-line pt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">Réponse</p>
                <p className="mt-3 whitespace-pre-wrap break-words text-xl leading-relaxed text-white/90 sm:text-2xl">{card.back}</p>
              </motion.div>
            ) : (
              <p className="mt-10 text-center text-sm text-white/55">Réfléchis, puis touche la carte pour voir la réponse</p>
            )}
          </motion.button>
        </AnimatePresence>
      </div>

      <div className="sticky bottom-20 mt-6 pb-2 lg:bottom-4">
        {shown ? (
          <div className="grid grid-cols-4 gap-2">
            {GRADES.map(b => (
              <button key={b.g} onClick={() => grade(b.g)} disabled={busy}
                className={`flex flex-col items-center rounded-2xl border bg-panel px-2 py-3 backdrop-blur-xl transition-colors disabled:opacity-60 ${b.cls}`}>
                <span className="text-sm font-semibold">{b.label}</span>
                <span className="mt-0.5 text-xs opacity-75">{b.g === 0 ? "dans la séance" : intervalLabel(nextInterval(card, b.g))}</span>
              </button>
            ))}
          </div>
        ) : (
          <button onClick={() => setShown(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-4 text-base font-bold text-on-brand hover:bg-brand-hover">
            <RotateCcw className="h-4 w-4" /> Voir la réponse
          </button>
        )}
        <p className="mt-2 hidden text-center text-xs text-white/50 sm:block">Espace pour retourner · 1 2 3 4 pour répondre</p>
      </div>
    </div>
  )
}

export default function SessionPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>}>
      <Session />
    </Suspense>
  )
}
