"use client"

// Le tableau d'honneur : on classe l'effort (heures de révision, régularité),
// jamais les notes. Mise en page inspirée des tableaux de rang japonais :
// papier, filets d'encre, sceaux vermillon pour le podium.

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { Flame, Clock, Zap, Loader2, EyeOff, ArrowUp, Trophy } from "lucide-react"
import { PageHero, Em } from "@/components/app-motion"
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
    <span className="flex flex-shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#2a2a2e,#0b0b0c)] font-bold text-[#fff]"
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
  // Ordre visuel : 2 · 1 · 3, le premier sur la plus haute marche
  const order = [top[1], top[0], top[2]].filter(Boolean) as Member[]
  const H = { 1: 132, 2: 96, 3: 72 } as Record<number, number>
  return (
    <ol className="grid grid-cols-3 items-end gap-2 sm:gap-3" aria-label="Podium">
      {order.map(u => {
        const rank = top.indexOf(u) + 1
        return (
          <motion.li key={u.id} initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + 0.1 * (3 - rank), duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-w-0 flex-col items-center text-center">
            <span className={cn("relative rounded-full p-[3px]", rank === 1 ? "bg-[linear-gradient(135deg,#ffe14d,#ff9f1c)] shadow-[0_0_30px_rgba(255,212,0,.45)]" : "bg-[rgba(255,255,255,.35)]", u.is_me && "outline outline-2 outline-offset-2 outline-[#fff]")}>
              <Avatar u={u} size={rank === 1 ? 64 : 50} />
            </span>
            <span className="mt-2 w-full truncate text-sm font-bold text-[#fff]">{first(u)}</span>
            <span className="font-display text-lg font-bold tabular-nums text-[#fff] sm:text-xl">{fmt(u, tab)}</span>
            <motion.span initial={reduce ? false : { height: 0 }} animate={{ height: H[rank] }} transition={{ delay: 0.15 + 0.1 * (3 - rank), duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className={cn("mt-3 flex w-full items-start justify-center overflow-hidden rounded-t-2xl pt-2 font-display text-4xl font-bold leading-none",
                rank === 1 ? "bg-[linear-gradient(180deg,rgba(255,255,255,.95),rgba(255,255,255,.7))] text-[#c4280a]" : "bg-[linear-gradient(180deg,rgba(255,255,255,.3),rgba(255,255,255,.08))] text-[#fff]")}
              aria-hidden>{rank}</motion.span>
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
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHero tone="red" kicker="Tableau d'honneur" icon={Trophy}
        title={<>Qui révise <Em>le plus ?</Em></>}
        sub="On classe l'effort, jamais les notes. Tu peux te masquer à tout moment dans les paramètres."
        stats={me && !loading ? [
          { value: myRank, suffix: myRank === 1 ? "re" : "e", label: `ta place sur ${sorted.length}` },
          { value: 0, text: fmt(me, tab), label: current.hint.toLowerCase() },
        ] : undefined}
        actions={
          <div className="flex rounded-full bg-[rgba(0,0,0,.16)] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)]" role="tablist" aria-label="Classer par">
            {TABS.map(t => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
                className={cn("relative inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors sm:px-4 sm:text-sm",
                  tab === t.id ? "text-[#121110]" : "text-[rgba(255,255,255,.85)] hover:text-[#fff]")}>
                {tab === t.id && <motion.span layoutId="lb-tab" className="absolute inset-0 rounded-full bg-[#fff]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <t.icon className="relative hidden h-4 w-4 sm:block" /><span className="relative">{t.label}</span>
              </button>
            ))}
          </div>
        }>
        {loading ? (
          <div className="flex h-56 items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-[#fff]" /></div>
        ) : error ? (
          <p className="rounded-3xl bg-[rgba(0,0,0,.18)] p-8 text-center text-[#fff]">Impossible de charger le classement. Réessaie dans un instant.</p>
        ) : visible.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-[rgba(255,255,255,.5)] p-8 text-center text-[#fff]">Personne n'apparaît encore ici. Lance une session : ton nom sera le premier.</p>
        ) : (
          <Podium top={top} tab={tab} />
        )}
      </PageHero>

      {/* Ma position */}
      {me && !loading && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="ss-card flex flex-wrap items-center gap-4 p-4 sm:p-5">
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
            <Link href="/focus" className="kz-cta ss-shine inline-flex min-h-11 w-full items-center justify-center px-5 text-sm font-semibold sm:w-auto">Réviser maintenant</Link>
          )}
        </motion.div>
      )}

      {/* La suite du tableau, sur papier ligné */}
      {rest.length > 0 && (
        <section aria-labelledby="suite" className="ss-card overflow-hidden">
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
