"use client"

import { useCallback, useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Gift, Check, Loader2, Target, Timer, Flame, ListChecks, Sprout, PenLine } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
import { QUESTS, claimQuest, getDailyQuests, XP_EVENT, type QuestId, type QuestState } from "@/lib/xp"

const QUEST_ICONS = { focus_2x25: Timer, focus_90: Flame, tasks_3: ListChecks, habit_1: Sprout, journal_1: PenLine } as const

/** 3 quêtes par jour, choisies selon la date ; le serveur vérifie et donne l'XP */
function questsOfTheDay(day: string): typeof QUESTS {
  const seed = day.split("-").reduce((a, n) => a + Number(n), 0)
  const focus = seed % 2 === 0 ? QUESTS[0] : QUESTS[1]
  const others = QUESTS.slice(2)
  return [focus, others[seed % 3], others[(seed + 1) % 3]]
}

export function DailyQuests() {
  const [state, setState] = useState<QuestState | null>(null)
  const [claiming, setClaiming] = useState<QuestId | null>(null)

  const refresh = useCallback(() => { getDailyQuests().then(s => s && setState(s)) }, [])
  useEffect(() => {
    refresh()
    window.addEventListener(XP_EVENT, refresh)
    return () => window.removeEventListener(XP_EVENT, refresh)
  }, [refresh])

  if (!state) {
    return <GlassCard className="flex h-full min-h-40 items-center justify-center p-5"><Loader2 className="h-5 w-5 animate-spin text-white/30" /></GlassCard>
  }

  const quests = questsOfTheDay(state.day)
  const claimKey = (id: QuestId) => `${id}:${state.day}`
  const doneCount = quests.filter(q => state.claimed.includes(claimKey(q.id))).length

  async function claim(id: QuestId) {
    setClaiming(id)
    await claimQuest(id)
    setClaiming(null)
    refresh()
  }

  return (
    <GlassCard className="h-full p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold"><Target className="h-5 w-5 text-brand" /> Quêtes du jour</h2>
        <span className="text-xs text-white/50">{doneCount}/3 terminées</span>
      </div>
      <div className="space-y-2.5">
        {quests.map(q => {
          const value = Math.min(state.progress[q.id] ?? 0, q.target)
          const pct = (value / q.target) * 100
          const claimed = state.claimed.includes(claimKey(q.id))
          const ready = value >= q.target && !claimed
          return (
            <div key={q.id} className="flex items-center gap-3 rounded-xl px-3 py-2.5"
              style={{ background: claimed ? "rgba(74,222,128,0.07)" : "color-mix(in srgb, var(--color-white) 3%, transparent)", border: `1px solid ${claimed ? "rgba(74,222,128,0.25)" : "color-mix(in srgb, var(--color-white) 6%, transparent)"}` }}>
              <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                style={{ background: claimed ? "rgba(74,222,128,0.15)" : "color-mix(in srgb, var(--brand) 14%, transparent)" }}>
                {(() => { const I = QUEST_ICONS[q.id]; return <I className={`h-[18px] w-[18px] ${claimed ? "text-green-400" : "text-brand"}`} /> })()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`truncate text-sm ${claimed ? "text-white/50 line-through" : "text-white/85"}`}>{q.title}</span>
                  <span className="flex-shrink-0 text-xs font-bold text-amber-300/80">+{q.xp} XP</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <motion.div className="h-full rounded-full" style={{ background: claimed ? "#4ade80" : "linear-gradient(90deg,var(--brand),var(--gold))" }}
                      initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
                  </div>
                  <span className="text-[11px] text-white/40">{value}/{q.target} {q.unit}</span>
                </div>
              </div>
              {claimed ? (
                <Check className="h-5 w-5 flex-shrink-0 text-green-400" />
              ) : ready ? (
                <motion.button onClick={() => claim(q.id)} disabled={claiming === q.id}
                  animate={{ scale: [1, 1.06, 1] }} transition={{ repeat: Infinity, duration: 1.6 }}
                  className="flex flex-shrink-0 items-center gap-1 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 px-2.5 py-1.5 text-xs font-bold text-black">
                  {claiming === q.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Gift className="h-3 w-3" />} Récupérer
                </motion.button>
              ) : null}
            </div>
          )
        })}
      </div>
    </GlassCard>
  )
}
