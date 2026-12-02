"use client"

// Le journal façon cerisier : chaque note est une fleur de sakura accrochée à une branche.

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Trash2 } from "lucide-react"
import { useTheme } from "@/lib/theme"

/** Teintes de pétales (une par note, choisie à partir de son identifiant) */
export const SAKURA_SHADES = ["#f9c6d6", "#f7b2c8", "#fbd3e0", "#f4a6bf", "#fde2ea", "#f3b7cf"]

export function shadeFor(id: string) {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return SAKURA_SHADES[h % SAKURA_SHADES.length]
}

/** Une fleur de sakura : 5 pétales échancrés, étamines au centre */
export function SakuraFlower({ size = 92, color = "#f7b2c8", glow = false }: { size?: number; color?: string; glow?: boolean }) {
  const petal = "M0 -4 C -15 -14, -17 -36, -7 -44 L 0 -38 L 7 -44 C 17 -36, 15 -14, 0 -4 Z"
  return (
    <svg width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true"
      style={glow ? { filter: "drop-shadow(0 6px 14px rgba(190,60,110,0.35))" } : { filter: "drop-shadow(0 4px 8px rgba(120,40,80,0.18))" }}>
      <defs>
        <radialGradient id={`sk${color.slice(1)}`} cx="0" cy="0" r="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#d9487c" stopOpacity=".55" />
          <stop offset=".35" stopColor={color} />
          <stop offset="1" stopColor="#fff5f8" />
        </radialGradient>
      </defs>
      {[0, 72, 144, 216, 288].map(a => (
        <path key={a} d={petal} transform={`rotate(${a})`} fill={`url(#sk${color.slice(1)})`} stroke="#d7849f" strokeWidth=".8" />
      ))}
      {[0, 72, 144, 216, 288].map(a => (
        <path key={`v${a}`} d="M0 -6 L0 -26" transform={`rotate(${a})`} stroke="#e58aa9" strokeWidth=".9" opacity=".6" />
      ))}
      {Array.from({ length: 10 }, (_, i) => {
        const ang = (i / 10) * Math.PI * 2, r = 9 + (i % 2) * 3
        return (
          <g key={i}>
            <line x1="0" y1="0" x2={Math.cos(ang) * r} y2={Math.sin(ang) * r} stroke="#c2185b" strokeWidth=".9" />
            <circle cx={Math.cos(ang) * r} cy={Math.sin(ang) * r} r="1.6" fill="#f2b33d" />
          </g>
        )
      })}
      <circle r="3.2" fill="#c2185b" />
    </svg>
  )
}

function useColumns() {
  const ref = useRef<HTMLDivElement>(null)
  const [cols, setCols] = useState(4)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width
      setCols(w < 460 ? 2 : w < 760 ? 3 : w < 1100 ? 4 : 5)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return { ref, cols }
}

export type BlossomItem = {
  id: string; title: string; date: string; moodEmoji: string
  categoryLabel: string; categoryColor: string
}

/** Hauteur de la branche à une position horizontale (0 → 1) */
const branchY = (t: number, row: number) => 26 + 9 * Math.sin(t * Math.PI * 2.2 + row * 1.7)

export function SakuraBranches({ items, onOpen, onDelete }: {
  items: BlossomItem[]; onOpen: (id: string) => void; onDelete: (id: string, e: React.MouseEvent) => void
}) {
  const { ref, cols } = useColumns()
  const { theme } = useTheme()
  const day = theme === "day"
  const bark = day ? "#5b3a4a" : "#b78aa2"
  const barkDark = day ? "#3f2433" : "#8d6580"
  const rows: BlossomItem[][] = []
  for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols))

  return (
    <div ref={ref} className="flex flex-col gap-4 rounded-3xl border border-line bg-panel px-2 pb-4 pt-2 backdrop-blur-xl sm:px-4">
      {rows.map((row, r) => {
        // Branche : courbe douce qui traverse toute la ligne, avec quelques rameaux
        const pts = Array.from({ length: 41 }, (_, i) => [i * 25, branchY(i / 40, r)] as const)
        const d = "M" + pts.map(([x, y]) => `${x} ${y}`).join(" L")
        const twigs = [0.12, 0.38, 0.63, 0.88].map((t, i) => {
          const x = t * 1000, y = branchY(t, r), up = i % 2 === 0
          return `M${x} ${y} q 14 ${up ? -14 : 12} 34 ${up ? -18 : 14}`
        })
        return (
          <div key={r} className="relative">
            <svg className="pointer-events-none absolute inset-x-0 top-0 h-[60px] w-full" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
              <path d={d} fill="none" stroke={barkDark} strokeWidth="9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              <path d={d} fill="none" stroke={bark} strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              {twigs.map(t => <path key={t} d={t} fill="none" stroke={bark} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />)}
            </svg>
            <div className="relative grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              <AnimatePresence initial={false}>
                {row.map((it, c) => {
                  const t = (c + 0.5) / cols
                  const attach = branchY(t, r)
                  const drop = 34 + ((c * 7 + r * 3) % 3) * 12   // longueur de la tige, variée
                  const delay = ((c + r) % 5) * 0.35
                  return (
                    <motion.div key={it.id} layout
                      initial={{ opacity: 0, scale: 0.6, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.5, y: 30, rotate: 25 }}
                      transition={{ type: "spring", stiffness: 260, damping: 22 }}
                      className="group relative flex flex-col items-center pb-2">
                      {/* tige accrochée à la branche */}
                      <svg width="20" height={drop + 4} className="block" style={{ marginTop: attach - 2 }} aria-hidden="true">
                        <path d={`M10 0 C 6 ${drop * 0.4}, 14 ${drop * 0.7}, 10 ${drop + 4}`} fill="none" stroke={bark} strokeWidth="2" strokeLinecap="round" />
                      </svg>
                      <motion.button onClick={() => onOpen(it.id)}
                        aria-label={`Ouvrir la note « ${it.title} »`}
                        style={{ transformOrigin: "50% -20px", marginTop: -14 }}
                        animate={{ rotate: [-3, 3, -3] }}
                        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay }}
                        whileHover={{ scale: 1.12, rotate: 0 }} whileTap={{ scale: 0.95 }}
                        className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]">
                        <span className="relative block">
                          {/* Le soir, chaque fleur luit comme une petite lanterne */}
                          {!day && (
                            <motion.span aria-hidden="true" className="pointer-events-none absolute inset-[-34px] rounded-full"
                              style={{ background: "radial-gradient(circle, rgba(255,200,220,0.9) 0%, rgba(255,160,200,0.45) 30%, rgba(247,130,180,0.15) 52%, transparent 70%)", mixBlendMode: "screen" }}
                              animate={{ opacity: [0.55, 1, 0.55], scale: [0.95, 1.05, 0.95] }}
                              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay }} />
                          )}
                          <span className="relative block" style={!day ? { filter: "brightness(1.08) drop-shadow(0 0 6px rgba(255,220,235,0.95)) drop-shadow(0 0 16px rgba(255,150,195,0.7))" } : undefined}>
                            <SakuraFlower size={92} color={shadeFor(it.id)} />
                          </span>
                        </span>
                      </motion.button>
                      <button onClick={() => onOpen(it.id)} className="mt-1 max-w-[160px] px-1 text-center">
                        <span className="block truncate text-sm font-semibold text-white">{it.title}</span>
                        <span className="mt-0.5 flex items-center justify-center gap-1.5 text-[11px] text-white/55">
                          <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: it.categoryColor }} />
                          <span className="truncate">{it.categoryLabel}</span>
                        </span>
                        <span className="block text-[11px] text-white/45">{it.moodEmoji} {it.date}</span>
                      </button>
                      <button onClick={e => onDelete(it.id, e)} aria-label={`Supprimer « ${it.title} »`}
                        style={{ top: attach + drop - 8 }}
                        className="absolute left-1/2 ml-9 flex h-7 w-7 items-center justify-center rounded-full bg-surface/90 text-white/50 opacity-0 shadow transition group-hover:opacity-100 hover:text-red-400 focus:opacity-100">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          </div>
        )
      })}
    </div>
  )
}
