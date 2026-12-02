"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { QUOTES, contextualMessage, type QuoteContext } from "@/lib/quotes"

const TONE_COLORS = { alert: "#fb923c", praise: "#4ade80", info: "#22d3ee" } as const

/** Un message lié à ta situation (série en danger, bravo…), puis des citations qui défilent */
export function SmartQuote({ context, className = "" }: { context: Omit<QuoteContext, "hour">; className?: string }) {
  const [index, setIndex] = useState<number | null>(null)
  const [hour, setHour] = useState(12)

  useEffect(() => {
    setHour(new Date().getHours())
    setIndex(Math.floor(Math.random() * QUOTES.length))
    const id = setInterval(() => setIndex(p => ((p ?? 0) + 1) % QUOTES.length), 15000)
    return () => clearInterval(id)
  }, [])

  const ctx = contextualMessage({ ...context, hour })
  const quote = index === null ? null : QUOTES[index]

  return (
    <div className={className}>
      {ctx && (
        <div className="mb-3 flex items-start gap-2 rounded-xl px-3 py-2 text-sm"
          style={{ background: `${TONE_COLORS[ctx.tone]}14`, border: `1px solid ${TONE_COLORS[ctx.tone]}33`, color: TONE_COLORS[ctx.tone] }}>
          <span>{ctx.emoji}</span>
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
              style={{ fontFamily: "var(--font-sora),sans-serif" }}>
              « {quote.text} »
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      <button onClick={() => setIndex(p => ((p ?? 0) + 1) % QUOTES.length)}
        className="mt-2 text-xs text-white/40 hover:text-white/70 transition-colors">
        Autre citation →
      </button>
    </div>
  )
}
