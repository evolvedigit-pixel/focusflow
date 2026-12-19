"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Flame, Trophy, Sun } from "lucide-react"
import { QUOTES, contextualMessage, type QuoteContext } from "@/lib/quotes"

const TONE_COLORS = { alert: "var(--gold)", praise: "var(--seal)", info: "var(--brand)" } as const
const TONE_ICONS = { alert: Flame, praise: Trophy, info: Sun } as const

/** Un message lié à ta situation (série à garder, bravo…), puis des citations qui défilent */
export function SmartQuote({ context, className = "", showContext = true }: { context: Omit<QuoteContext, "hour">; className?: string; showContext?: boolean }) {
  const [index, setIndex] = useState<number | null>(null)
  const [hour, setHour] = useState(12)

  useEffect(() => {
    setHour(new Date().getHours())
    setIndex(Math.floor(Math.random() * QUOTES.length))
    const id = setInterval(() => setIndex(p => ((p ?? 0) + 1) % QUOTES.length), 15000)
    return () => clearInterval(id)
  }, [])

  const ctx = showContext ? contextualMessage({ ...context, hour }) : null
  const quote = index === null ? null : QUOTES[index]

  return (
    <div className={className}>
      {ctx && (
        <div className="mb-3 flex items-start gap-2 rounded-xl px-3 py-2 text-sm"
          style={{ background: `color-mix(in srgb, ${TONE_COLORS[ctx.tone]} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${TONE_COLORS[ctx.tone]} 30%, transparent)`, color: TONE_COLORS[ctx.tone] }}>
          {(() => { const I = TONE_ICONS[ctx.tone]; return <I className="mt-0.5 h-4 w-4 flex-shrink-0" /> })()}
          <span className="font-medium leading-snug">{ctx.text}</span>
        </div>
      )}
      <div className="min-h-[3.5rem]">
        <AnimatePresence mode="wait">
          {quote && (
            <motion.p key={index}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.4 }}
              className="text-lg font-semibold leading-snug text-white/85 sm:text-xl"
              style={{ fontFamily: "var(--font-display)" }}>
              « {quote.text} »
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <button onClick={() => setIndex(p => ((p ?? 0) + 1) % QUOTES.length)}
        className="mt-2 text-xs text-white/65 hover:text-white/70 transition-colors">
        Autre citation →
      </button>
    </div>
  )
}
