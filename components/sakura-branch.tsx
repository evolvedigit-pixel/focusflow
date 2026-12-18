"use client"

// Journal StudySeal v2 : chaque note est une fiche de carnet (papier ligné, onglet de couleur).
// Les noms d'export restent ceux d'avant pour ne pas toucher la page Journal.

import { AnimatePresence, motion } from "framer-motion"
import { Trash2 } from "lucide-react"

// Couleurs d'onglet : vert mousse, kaki, ardoise, ocre, sauge, brique
export const SAKURA_SHADES = ["#1f7a52", "#a8521b", "#3f6f9e", "#b08a1c", "#6f9a7e", "#9a4b3c"]

export function shadeFor(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return SAKURA_SHADES[h % SAKURA_SHADES.length]
}

/** Petite pastille d'onglet (remplace l'ancienne fleur) */
export function SakuraFlower({ size = 40, color = SAKURA_SHADES[0] }: { size?: number; color?: string; glow?: boolean }) {
  const s = Math.max(20, Math.round(size / 2))
  return <span aria-hidden className="block rounded-md" style={{ width: s, height: Math.round(s * 0.55), background: color }} />
}

export type BlossomItem = {
  id: string; title: string; date: string; moodEmoji: string
  categoryLabel: string; categoryColor: string
}

export function SakuraBranches({ items, onOpen, onDelete }: {
  items: BlossomItem[]; onOpen: (id: string) => void; onDelete: (id: string, e: React.MouseEvent) => void
}) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <AnimatePresence initial={false}>
        {items.map(it => (
          <motion.li key={it.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
            className="group relative">
            <button onClick={() => onOpen(it.id)} aria-label={`Ouvrir la note « ${it.title} »`}
              className="kz-lift flex w-full flex-col overflow-hidden rounded-xl border border-line bg-surface text-left">
              <span className="h-1.5 w-full" style={{ background: shadeFor(it.id) }} />
              <span className="flex flex-1 flex-col gap-3 p-4"
                style={{ backgroundImage: "repeating-linear-gradient(transparent 0 27px, var(--line) 27px 28px)", backgroundPosition: "0 52px" }}>
                <span className="flex items-center justify-between gap-2 text-xs font-bold text-ink-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ background: it.categoryColor }} />
                    <span className="truncate uppercase tracking-[0.08em]">{it.categoryLabel}</span>
                  </span>
                  <span className="flex-shrink-0">{it.moodEmoji}</span>
                </span>
                <span className="line-clamp-2 min-h-[56px] font-display text-lg font-bold leading-7 text-ink">{it.title}</span>
                <span className="text-xs font-semibold text-ink-2">{it.date}</span>
              </span>
            </button>
            <button onClick={e => onDelete(it.id, e)} aria-label={`Supprimer « ${it.title} »`}
              className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 opacity-0 transition hover:bg-muted hover:text-red-400 focus:opacity-100 group-hover:opacity-100">
              <Trash2 className="h-4 w-4" />
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}
