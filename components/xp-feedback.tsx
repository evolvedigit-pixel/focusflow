"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Zap, AlertCircle } from "lucide-react"
import { LevelUpPopup } from "@/components/level-up-popup"
import { XP_EVENT, XP_ERROR_EVENT, type XpResult } from "@/lib/xp"

type Toast = { id: number; kind: "xp" | "error"; text: string; sub?: string }

/** Affiche « +15 XP » en bas de l'écran et le popup de niveau, sur toutes les pages. */
export function XpFeedback() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const [levelUp, setLevelUp] = useState<number | null>(null)

  useEffect(() => {
    let n = 0
    const push = (t: Omit<Toast, "id">) => {
      const id = ++n
      setToasts(p => [...p.slice(-2), { ...t, id }])
      setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), 3200)
    }
    const onXp = (e: Event) => {
      const d = (e as CustomEvent<XpResult & { label: string }>).detail
      if (!d || d.awarded <= 0) return
      const bonus = d.multiplier && d.multiplier > 1 ? `Bonus série ×${d.multiplier.toString().replace(".", ",")}` : undefined
      push({ kind: "xp", text: `+${d.awarded} XP`, sub: bonus ? `${d.label} · ${bonus}` : d.label })
      if (d.leveled_up && d.level) setLevelUp(d.level)
    }
    const onErr = (e: Event) => push({ kind: "error", text: (e as CustomEvent<{ message: string }>).detail.message })
    window.addEventListener(XP_EVENT, onXp)
    window.addEventListener(XP_ERROR_EVENT, onErr)
    return () => {
      window.removeEventListener(XP_EVENT, onXp)
      window.removeEventListener(XP_ERROR_EVENT, onErr)
    }
  }, [])

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[998] lg:bottom-6 flex flex-col items-center gap-2 px-4" aria-live="polite">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div key={t.id}
              initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}
              className="flex items-center gap-3 rounded-2xl px-4 py-3 shadow-2xl backdrop-blur-xl"
              style={{
                background: t.kind === "xp" ? "rgba(20,14,40,0.92)" : "rgba(40,14,14,0.92)",
                border: `1px solid ${t.kind === "xp" ? "rgba(167,139,250,0.35)" : "rgba(248,113,113,0.35)"}`,
              }}>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl"
                style={{ background: t.kind === "xp" ? "linear-gradient(135deg,#f59e0b,#fbbf24)" : "rgba(248,113,113,0.2)" }}>
                {t.kind === "xp" ? <Zap className="h-4 w-4 text-black" /> : <AlertCircle className="h-4 w-4 text-red-300" />}
              </div>
              <div>
                <div className={t.kind === "xp" ? "font-black text-amber-300" : "text-sm font-medium text-red-200"}>{t.text}</div>
                {t.sub && <div className="text-xs text-white/60">{t.sub}</div>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {levelUp && <LevelUpPopup newLevel={levelUp} onClose={() => setLevelUp(null)} />}
    </>
  )
}
