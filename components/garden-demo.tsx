"use client"

// Démo du jardin zen sur la page d'accueil : le visiteur fait glisser le temps de focus
// et voit son jardin pousser en direct.

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Plus, RotateCcw, Sparkles, Flower2 } from "lucide-react"
import { ZenGarden } from "@/components/zen-garden"
import { GARDEN_ITEMS, nextItem, fmtMinutes } from "@/lib/garden"
import { useTheme } from "@/lib/theme"

const MAX = 3300
const AUTO_TO = 1300

export function GardenDemo() {
  const { theme } = useTheme()
  const [min, setMin] = useState(0)
  const [regular, setRegular] = useState(true)
  const touched = useRef(false)
  const box = useRef<HTMLDivElement>(null)

  // La première fois qu'il apparaît, le jardin pousse tout seul (sauf si le visiteur a déjà touché)
  useEffect(() => {
    const el = box.current
    if (!el) return
    let id: ReturnType<typeof setInterval> | undefined
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || touched.current) return
      io.disconnect()
      if (reduce) { setMin(AUTO_TO); return }
      id = setInterval(() => {
        if (touched.current) { clearInterval(id); return }
        setMin(m => {
          const n = Math.min(AUTO_TO, m + 15)
          if (n >= AUTO_TO) clearInterval(id)
          return n
        })
      }, 45)
    }, { threshold: 0.45 })
    io.observe(el)
    return () => { io.disconnect(); if (id) clearInterval(id) }
  }, [])

  const set = (v: number) => { touched.current = true; setMin(Math.max(0, Math.min(MAX, v))) }
  const got = GARDEN_ITEMS.filter(i => min >= i.at)
  const last = got[got.length - 1]
  const next = nextItem(min)
  const day = theme === "day"

  return (
    <div ref={box} className="relative mx-auto max-w-xl">
      <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl">
        <div className="relative aspect-[5/3]">
          <ZenGarden points={min} active7={regular ? 5 : 1} day={day} className="absolute inset-0 h-full w-full" />
          <AnimatePresence mode="wait">
            {last && (
              <motion.div key={last.id} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold backdrop-blur"
                style={{ background: day ? "rgba(255,250,246,.82)" : "rgba(29,19,40,.72)", color: day ? "#3b2a33" : "#fff" }}>
                <Sparkles className="h-3.5 w-3.5 text-gold" /> {last.name}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-4 border-t border-line p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm text-white/70">
              <span className="text-xl font-bold tabular-nums text-white">{fmtMinutes(min)}</span> de focus
            </p>
            <p className="text-xs text-white/60">{got.length} / {GARDEN_ITEMS.length} éléments</p>
          </div>

          <input type="range" min={0} max={MAX} step={5} value={min} onChange={e => set(Number(e.target.value))}
            aria-label="Temps de focus" className="w-full accent-[var(--brand)]" />

          <p className="min-h-[1.25rem] text-xs text-white/60">
            {next ? <>Encore <b className="text-white/85">{fmtMinutes(next.at - min)}</b> pour {next.name.charAt(0).toLowerCase() + next.name.slice(1)}</>
              : "Jardin complet : plus de 50 heures de focus !"}
          </p>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => set(min + 25)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-sm font-semibold text-on-brand hover:bg-brand-hover">
              <Plus className="h-4 w-4" /> Une session de 25 min
            </button>
            <button onClick={() => { touched.current = true; setRegular(r => !r) }} aria-pressed={regular}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold ${regular ? "border-[color-mix(in_srgb,var(--brand)_45%,transparent)] bg-[color-mix(in_srgb,var(--brand)_12%,transparent)] text-white" : "border-line text-white/70"}`}>
              <Flower2 className="h-4 w-4" /> {regular ? "Régulier cette semaine" : "Peu venu cette semaine"}
            </button>
            <button onClick={() => set(0)} aria-label="Recommencer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm text-white/70 hover:text-white">
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
