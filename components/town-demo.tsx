"use client"

// Démo du jardin sur la page d'accueil : le visiteur « fait » des sessions,
// gagne des pièces, puis achète et place des éléments. Tout reste dans son navigateur.

import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Coins, RotateCcw, Timer, X } from "lucide-react"
import { TownMap, ItemPreview } from "@/components/town-map"
import { ITEM, SIZE, coinsFor, type TownGround, type TownObject } from "@/lib/town"
import { useTheme } from "@/lib/theme"

const START_OBJECTS: TownObject[] = [
  { id: "d1", item: "cerisier", x: 2, y: 2, flip: false },
  { id: "d2", item: "lanterne", x: 4, y: 3, flip: false },
  { id: "d3", item: "rocher", x: 6, y: 6, flip: true },
  { id: "d4", item: "bambou", x: 1, y: 6, flip: false },
]
const START_GROUND: TownGround[] = [
  ...[3, 4, 5, 6, 7, 8, 9].map(y => ({ x: 5, y, kind: "chemin" })),
  { x: 7, y: 2, kind: "eau" }, { x: 8, y: 2, kind: "koi" }, { x: 7, y: 3, kind: "eau" }, { x: 8, y: 3, kind: "eau" },
  { x: 3, y: 7, kind: "fleurs" }, { x: 2, y: 8, kind: "fleurs" },
]
const SHOP = ["azalee", "erable", "pin", "pont", "torii", "maison", "pavillon", "pagode"]
const SESSIONS = [25, 50, 90]

export function TownDemo() {
  const { theme } = useTheme()
  const [coins, setCoins] = useState(120)
  const [objects, setObjects] = useState<TownObject[]>(START_OBJECTS)
  const [buying, setBuying] = useState<string | null>(null)
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null)
  const [gain, setGain] = useState<{ n: number; k: number } | null>(null)

  function free(item: string, x: number, y: number) {
    const it = ITEM[item]
    if (x + it.w > SIZE || y + it.d > SIZE) return false
    return !objects.some(o => {
      const O = ITEM[o.item]
      return o.x! < x + it.w && x < o.x! + O.w && o.y! < y + it.d && y < o.y! + O.d
    })
  }

  function place(x: number, y: number) {
    if (!buying) return
    if (!free(buying, x, y)) { setHover({ x, y }); return }
    if (hover && (hover.x !== x || hover.y !== y) && !window.matchMedia("(hover: hover)").matches) { setHover({ x, y }); return }
    setObjects(o => [...o, { id: `n${Date.now()}`, item: buying, x, y, flip: false }])
    setCoins(c => c - ITEM[buying].price)
    setBuying(null); setHover(null)
  }

  function session(min: number) {
    const n = coinsFor(min)
    setCoins(c => c + n)
    setGain({ n, k: Date.now() })
  }

  const ghost = buying && hover ? { item: buying, x: hover.x, y: hover.y, flip: false, ok: free(buying, hover.x, hover.y) } : null

  return (
    <div className="relative mx-auto w-full min-w-0 max-w-xl">
      <div className="overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-[var(--shadow)]">
        <div className="relative">
          <TownMap objects={objects} ground={START_GROUND} night={theme === "night"} ghost={ghost} showGrid={!!buying}
            onTile={place} onHover={buying ? (x, y) => { if (window.matchMedia("(hover: hover)").matches) setHover({ x, y }) } : undefined}
            className="block h-auto w-full touch-manipulation select-none" />
          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-surface/90 px-3 py-1.5 text-sm font-bold text-gold backdrop-blur">
            <Coins className="h-4 w-4" /> {coins}
            <AnimatePresence>
              {gain && (
                <motion.span key={gain.k} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -18 }} transition={{ duration: 1.4 }}
                  onAnimationComplete={() => setGain(null)} className="absolute -right-10 text-sm font-bold text-gold">+{gain.n}</motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>

        {buying && (
            <div className="flex items-center gap-2 border-t border-line bg-[color-mix(in_srgb,var(--brand)_10%,transparent)] px-3 py-2 text-sm text-white">
              <ItemPreview item={buying} className="h-9 w-9 flex-shrink-0" />
              <span className="flex-1">Touche une case pour poser : <b>{ITEM[buying].name}</b></span>
              <button onClick={() => { setBuying(null); setHover(null) }} aria-label="Annuler" className="text-white/70"><X className="h-4 w-4" /></button>
            </div>
          )}
        <div className="space-y-3 border-t border-line p-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/55">1. Fais une session</p>
            <div className="flex flex-wrap gap-2">
              {SESSIONS.map(m => (
                <button key={m} onClick={() => session(m)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm font-semibold text-white/85 hover:border-white/30">
                  <Timer className="h-4 w-4 text-brand" /> {m} min <span className="text-gold">+{coinsFor(m)}</span>
                </button>
              ))}
              <button onClick={() => { setCoins(120); setObjects(START_OBJECTS); setBuying(null) }} aria-label="Recommencer"
                className="ml-auto inline-flex items-center rounded-xl border border-line px-3 py-2 text-white/60 hover:text-white"><RotateCcw className="h-4 w-4" /></button>
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/55">2. Achète et place</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {SHOP.map(id => {
                const it = ITEM[id], ok = coins >= it.price
                return (
                  <button key={id} onClick={() => { if (ok) { setBuying(id); setHover(null) } }} disabled={!ok}
                    className={`flex w-[4.75rem] flex-shrink-0 flex-col items-center rounded-xl border p-1.5 text-[11px] ${buying === id ? "border-brand" : "border-line"} ${ok ? "" : "opacity-45"}`}>
                    <ItemPreview item={id} className="h-12 w-12" />
                    <span className="line-clamp-1 text-white/80">{it.name}</span>
                    <span className="inline-flex items-center gap-0.5 font-bold text-gold"><Coins className="h-3 w-3" />{it.price}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
