"use client"

// « Juste 5 minutes » : pour les jours sans motivation, une seule mini-tâche, tout de suite.

import { useMemo, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { Feather, Shuffle, Play, X, Layers, ListChecks, BookOpen, Timer } from "lucide-react"

type Idea = { key: string; icon: typeof Layers; title: string; detail: string; href: string }

export function JustFive({ cardsDue, tasks, subjects }: { cardsDue: number; tasks: string[]; subjects: string[] }) {
  const [open, setOpen] = useState(false)
  const [i, setI] = useState(0)

  const ideas = useMemo<Idea[]>(() => {
    const list: Idea[] = []
    if (cardsDue > 0) list.push({ key: "cards", icon: Layers, title: `Revoir ${Math.min(5, cardsDue)} fiche${cardsDue > 1 ? "s" : ""}`, detail: "Une à la fois. Tu t'arrêtes quand tu veux.", href: "/reviser/session?juste=5" })
    for (const t of tasks.slice(0, 3)) list.push({ key: `t-${t}`, icon: ListChecks, title: `5 min sur « ${t} »`, detail: "Pas besoin de finir : juste commencer.", href: `/focus?juste=5&matiere=${encodeURIComponent(t.slice(0, 40))}` })
    for (const s of [...subjects].sort(() => Math.random() - 0.5).slice(0, 3)) list.push({ key: `s-${s}`, icon: BookOpen, title: `5 min de ${s}`, detail: "Relis une page de ton cours, ou refais un exercice.", href: `/focus?juste=5&matiere=${encodeURIComponent(s)}` })
    list.push({ key: "focus", icon: Timer, title: "5 minutes de focus", detail: "Choisis n'importe quoi de petit, et lance le minuteur.", href: "/focus?juste=5" })
    return list
  }, [cardsDue, tasks, subjects])

  const idea = ideas[i % ideas.length]

  return (
    <>
      <button onClick={() => { setI(0); setOpen(true) }}
        className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-[color-mix(in_srgb,var(--brand)_45%,transparent)] bg-[color-mix(in_srgb,var(--brand)_7%,transparent)] px-4 py-3.5 text-left transition hover:bg-[color-mix(in_srgb,var(--brand)_12%,transparent)]">
        <Feather className="h-5 w-5 flex-shrink-0 text-brand" />
        <span className="flex-1">
          <span className="block font-semibold text-white">Pas envie aujourd'hui ? Juste 5 minutes</span>
          <span className="block text-sm text-white/65">Une seule petite chose, et tu verras après.</span>
        </span>
        <Play className="h-4 w-4 flex-shrink-0 fill-current text-brand" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 px-4 pb-4 backdrop-blur-sm sm:items-center sm:pb-0"
            onClick={() => setOpen(false)} role="dialog" aria-modal="true" aria-label="Juste 5 minutes">
            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-3xl border border-line bg-surface p-6 shadow-2xl">
              <button onClick={() => setOpen(false)} aria-label="Fermer" className="absolute right-4 top-4 text-white/55 hover:text-white"><X className="h-5 w-5" /></button>
              <p className="text-sm font-semibold uppercase tracking-wider text-brand">Juste 5 minutes</p>
              <p className="mt-1 text-sm text-white/65">Pas d'objectif, pas de pression. Juste ça :</p>
              <AnimatePresence mode="wait">
                <motion.div key={idea.key} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }}
                  className="mt-4 flex items-start gap-3 rounded-2xl border border-line bg-panel p-4">
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--brand)_16%,transparent)]">
                    <idea.icon className="h-5 w-5 text-brand" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-white">{idea.title}</span>
                    <span className="block text-sm text-white/65">{idea.detail}</span>
                  </span>
                </motion.div>
              </AnimatePresence>
              <div className="mt-5 flex gap-2">
                {ideas.length > 1 && (
                  <button onClick={() => setI(n => n + 1)} className="flex items-center gap-1.5 rounded-xl border border-line px-4 py-3 text-sm font-semibold text-white/80 hover:text-white">
                    <Shuffle className="h-4 w-4" /> Autre idée
                  </button>
                )}
                <Link href={idea.href} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand py-3 font-semibold text-on-brand">
                  <Play className="h-4 w-4 fill-current" /> C'est parti
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
