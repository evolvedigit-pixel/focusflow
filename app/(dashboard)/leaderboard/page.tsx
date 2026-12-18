"use client"

// Le tableau d'honneur : on classe l'effort (heures de révision, régularité),
// jamais les notes. Mise en page inspirée des tableaux de rang japonais :
// papier, filets d'encre, sceaux vermillon pour le podium.

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { Flame, Clock, Zap, Loader2, EyeOff, ArrowUp } from "lucide-react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { localDay } from "@/lib/xp"

type Member = {
  id: string; name: string; avatar_url: string | null; level: number; total_xp: number
  streak: number; hours: number; sessions: number; is_me: boolean; hidden: boolean
}
type Tab = "heures" | "streak" | "xp"

const TABS: { id: Tab; label: string; icon: typeof Zap; hint: string }[] = [
  { id: "heures", label: "Heures de révision", icon: Clock, hint: "Le temps passé à réviser" },
  { id: "streak", label: "Régularité", icon: Flame, hint: "Les jours d'affilée" },
  { id: "xp", label: "XP", icon: Zap, hint: "Tout ce que tu as accompli" },
]

const value = (u: Member, tab: Tab) => tab === "xp" ? u.total_xp : tab === "heures" ? Number(u.hours) : u.streak
function fmt(u: Member, tab: Tab) {
  if (tab === "xp") return `${u.total_xp.toLocaleString("fr-FR")} XP`
  if (tab === "heures") return `${Number(u.hours).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} h`
  return `${u.streak} j`
}
function gap(a: Member, me: Member, tab: Tab) {
  const d = value(a, tab) - value(me, tab)
  if (tab === "xp") return `${(d + 1).toLocaleString("fr-FR")} XP`
  if (tab === "heures") return `${Math.max(0.1, d).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} h de révision`
  return `${d + 1} jour${d + 1 > 1 ? "s" : ""} de régularité`
}
const first = (u: Member) => u.is_me ? "Toi" : u.name.split(" ")[0]

function Avatar({ u, size }: { u: Member; size: number }) {
  const [broken, setBroken] = useState(false)
  const initials = u.name.split(/\s+/).map(s => s[0]).join("").slice(0, 2).toUpperCase() || "?"
  if (u.avatar_url && !broken) {
    return <img src={u.avatar_url} alt="" onError={() => setBroken(true)} className="flex-shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  }
  return (
    <span className="flex flex-shrink-0 items-center justify-center rounded-full bg-muted font-bold text-ink"
      style={{ width: size, height: size, fontSize: size * 0.36 }}>{initials}</span>
  )
}

/** Le rang dans un sceau : vermillon pour le podium, encre pour les autres */
function RankSeal({ rank, size = 40 }: { rank: number; size?: number }) {
  const podium = rank <= 3
  return (
    <span aria-hidden className={cn("relative inline-flex flex-shrink-0 items-center justify-center rounded-[22%] font-display font-bold",
      podium ? "-rotate-[5deg] bg-[var(--seal-stamp)] text-[#fff8ee]" : "border-2 border-line-strong text-ink-2")}
      style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {podium && <span className="absolute inset-[9%] rounded-[16%] border-[1.5px] border-[#fff8ee]/70" />}
      <span className="relative">{rank}</span>
    </span>
  )
}

function Podium({ top, tab }: { top: Member[]; tab: Tab }) {
  const reduce = useReducedMotion()
  // Ordre visuel : 2 · 1 · 3, le premier un peu plus haut
  const order = [top[1], top[0], top[2]].filter(Boolean) as Member[]
  return (
    <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="Podium">
      {order.map(u => {
        const rank = top.indexOf(u) + 1
        return (
          <motion.li key={u.id} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * rank }}
            className={cn("relative flex flex-col items-center rounded-[22px] border bg-surface px-2 pb-4 pt-5 text-center shadow-[var(--shadow)] sm:px-4",
              rank === 1 ? "border-[color-mix(in_srgb,var(--seal)_40%,transparent)] sm:pb-6 sm:pt-7" : "border-line",
              u.is_me && "ring-2 ring-brand")}>
            <RankSeal rank={rank} size={rank === 1 ? 46 : 38} />
            <span className="mt-3"><Avatar u={u} size={rank === 1 ? 60 : 48} /></span>
            <span className="mt-2 w-full truncate font-bold text-ink">{first(u)}</span>
            <span className="mt-0.5 font-display text-lg font-bold tabular-nums text-ink sm:text-xl">{fmt(u, tab)}</span>
          </motion.li>
        )
      })}
    </ol>
  )
}

export default function LeaderboardPage() {
  const [users, setUsers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [tab, setTab] = useState<Tab>("heures")

  useEffect(() => {
    createClient().rpc("leaderboard", { p_today: localDay() }).then(({ data, error }) => {
      if (error) { console.error(error); setError(true) }
      setUsers((data as Member[]) ?? [])
      setLoading(false)
    })
  }, [])

  // Les élèves masqués n'apparaissent pas (on montre juste son rang à l'élève concerné)
  const sorted = useMemo(() => [...users].sort((a, b) => value(b, tab) - value(a, tab) || b.total_xp - a.total_xp), [users, tab])
  const visible = sorted.filter(u => !u.hidden)
  const me = sorted.find(u => u.is_me)
  const myRank = me ? sorted.indexOf(me) + 1 : 0
  const ahead = me && myRank > 1 ? sorted[myRank - 2] : null
  const top = visible.slice(0, 3)
  const rest = visible.slice(3)
  const current = TABS.find(t => t.id === tab)!

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <p className="text-sm font-bold uppercase tracking-wider text-seal">Tableau d'honneur</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-ink sm:text-4xl">Qui révise le plus ?</h1>
        <p className="mt-1.5 max-w-lg text-ink-2">On classe l'effort, jamais les notes. Tu peux te masquer à tout moment dans les paramètres.</p>
      </motion.header>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Classer par">
        {TABS.map(t => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition",
              tab === t.id ? "bg-ink text-[var(--paper)]" : "border border-line bg-surface text-ink-2 hover:text-ink")}>
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-3xl border border-line bg-surface"><Loader2 className="h-7 w-7 animate-spin text-brand" /></div>
      ) : error ? (
        <div className="rounded-3xl border border-line bg-surface p-8 text-center text-ink-2">Impossible de charger le classement. Réessaie dans un instant.</div>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line-strong p-8 text-center text-ink-2">Personne n'apparaît encore ici. Lance une session : ton nom sera le premier.</div>
      ) : (
        <Podium top={top} tab={tab} />
      )}

      {/* Ma position */}
      {me && !loading && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow)]">
          <RankSeal rank={myRank} size={46} />
          <div className="min-w-[12rem] flex-1">
            <p className="font-bold text-ink">
              {myRank === 1 ? "Tu es en tête. Garde ta place !" : `Tu es ${myRank}e sur ${sorted.length}`}
            </p>
            <p className="text-sm text-ink-2">
              {ahead ? <><ArrowUp className="mr-1 inline h-3.5 w-3.5 text-brand" />Encore {gap(ahead, me, tab)} pour passer devant {ahead.hidden ? "un élève masqué" : ahead.name.split(" ")[0]}</>
                : `${fmt(me, tab)} · ${current.hint.toLowerCase()}`}
            </p>
          </div>
          {me.hidden ? (
            <Link href="/settings" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 text-xs font-bold text-ink-2 hover:text-ink">
              <EyeOff className="h-3.5 w-3.5" /> Masqué pour les autres
            </Link>
          ) : (
            <Link href="/focus" className="kz-cta inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-bold sm:w-auto">Réviser maintenant</Link>
          )}
        </motion.div>
      )}

      {/* La suite du tableau, sur papier ligné */}
      {rest.length > 0 && (
        <section aria-labelledby="suite" className="overflow-hidden rounded-3xl border border-line bg-surface">
          <h2 id="suite" className="border-b border-line px-5 py-3 text-xs font-bold uppercase tracking-wider text-ink-2">La suite du tableau</h2>
          <ol>
            {rest.map(u => {
              const rank = visible.indexOf(u) + 1
              return (
                <li key={u.id} className={cn("flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0 sm:px-5",
                  u.is_me && "bg-brand-soft")}>
                  <RankSeal rank={rank} size={32} />
                  <Avatar u={u} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink">{u.is_me ? "Toi" : u.name}</span>
                    <span className="text-xs text-ink-2">Niveau {u.level}</span>
                  </span>
                  <span className="font-display text-base font-bold tabular-nums text-ink">{fmt(u, tab)}</span>
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </div>
  )
}
