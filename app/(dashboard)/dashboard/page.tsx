"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import { Loader2, Play, Share2, Check, ArrowRight, Plus, ListChecks, CalendarDays, Flame, Zap } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
import { Button } from "@/components/ui/button"
import { SmartQuote } from "@/components/smart-quote"
import { DailyQuests } from "@/components/daily-quests"
import { getTodos, updateTodo, type Todo } from "@/lib/db"
import { streakMultiplier, localDay, XP_EVENT } from "@/lib/xp"
import { createClient } from "@/lib/supabase/client"
import { getStudyProfile, daysUntil } from "@/lib/study"

// Couleurs avec un sens fixe dans toute l'app
//   violet = action · orange = série · ambre = XP · vert = réussi

type ProfileLite = {
  name: string | null; display_name: string | null; level: number; xp: number
  xp_to_next_level: number; streak: number; last_session_date: string | null; onboarding_completed: boolean | null
}
type SessionLite = { duration: number; completed_at: string }

const DAYS = ["L", "M", "M", "J", "V", "S", "D"]
const PRIORITY_XP: Record<string, number> = { high: 50, medium: 25, low: 10 }
const PRIORITY_LABEL: Record<string, string> = { high: "Priorité haute", medium: "Priorité moyenne", low: "Priorité basse" }

function fmtMin(min: number) {
  const m = Math.round(min)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60), r = m % 60
  return r ? `${h}h${String(r).padStart(2, "0")}` : `${h}h`
}

function mondayOf(d: Date) {
  const m = new Date(d); m.setHours(0, 0, 0, 0)
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7))
  return m
}

// ── Bloc 3 : la prochaine tâche, cochable directement ──────────────────────
function NextTask({ todos, onDone }: { todos: Todo[]; onDone: (id: string) => void }) {
  const pending = todos.filter(t => !t.completed)
  const order = { high: 0, medium: 1, low: 2 } as Record<string, number>
  pending.sort((a, b) => (order[a.priority] ?? 1) - (order[b.priority] ?? 1))
  const [next, ...rest] = pending

  return (
    <GlassCard className="flex h-full flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold"><ListChecks className="h-5 w-5 text-brand" /> Prochaine tâche</h2>
        <Link href="/tasks" className="text-xs text-white/50 hover:text-white">Toutes les tâches →</Link>
      </div>
      {next ? (
        <>
          <div className="flex items-center gap-4 rounded-xl border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] bg-[color-mix(in_srgb,var(--brand)_10%,transparent)] p-4">
            <button onClick={() => onDone(next.id)} aria-label={`Terminer « ${next.title} »`}
              className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 border-[color-mix(in_srgb,var(--brand)_60%,transparent)] transition-colors hover:border-green-400 hover:bg-green-400/20">
              <Check className="h-4 w-4 text-transparent hover:text-green-300" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-white">{next.title}</p>
              <p className="text-xs text-white/50">{PRIORITY_LABEL[next.priority] ?? ""}</p>
            </div>
            <span className="text-sm font-bold text-amber-300">+{PRIORITY_XP[next.priority] ?? 25} XP</span>
          </div>
          {rest.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {rest.slice(0, 3).map(t => (
                <li key={t.id} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/[0.03]">
                  <button onClick={() => onDone(t.id)} aria-label={`Terminer « ${t.title} »`}
                    className="h-4 w-4 flex-shrink-0 rounded-full border border-white/25 hover:border-green-400" />
                  <span className="flex-1 truncate">{t.title}</span>
                  <span className="text-xs text-amber-300/70">+{PRIORITY_XP[t.priority] ?? 25}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/10 p-6 text-center">
          <p className="text-sm text-white/60">Aucune tâche en attente. Qu'est-ce que tu veux accomplir aujourd'hui ?</p>
          <Link href="/tasks">
            <Button size="sm" className="bg-brand text-on-brand hover:bg-brand-hover"><Plus className="mr-1 h-4 w-4" /> Ajouter une tâche</Button>
          </Link>
        </div>
      )}
    </GlassCard>
  )
}

// ── Bloc 4 : la semaine en un coup d'œil ───────────────────────────────────
function WeekGlance({ week, goalH, profile }: { week: number[]; goalH: number; profile: ProfileLite }) {
  const total = week.reduce((a, b) => a + b, 0)
  const max = Math.max(goalH * 60 / 7, ...week, 1)
  const today = (new Date().getDay() + 6) % 7
  const goalPct = Math.min(100, Math.round((total / 60 / goalH) * 100))
  const xpPct = profile.xp_to_next_level > 0 ? Math.min(100, (profile.xp / profile.xp_to_next_level) * 100) : 0

  return (
    <GlassCard className="p-5 sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold"><CalendarDays className="h-5 w-5 text-brand" /> Ta semaine</h2>
        <Link href="/analytics" className="text-xs text-white/50 hover:text-white">Voir l'analyse →</Link>
      </div>
      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex items-end gap-2" role="img" aria-label={`Focus de la semaine : ${fmtMin(total)}`}>
            {week.map((m, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5" title={`${fmtMin(m)}`}>
                <div className="flex h-24 w-full items-end">
                  <motion.div className="w-full rounded-t-md"
                    style={{ background: i === today ? "var(--brand)" : i < today ? "color-mix(in srgb, var(--color-white) 28%, transparent)" : "color-mix(in srgb, var(--color-white) 6%, transparent)", minHeight: 3 }}
                    initial={{ height: 0 }} animate={{ height: `${(m / max) * 100}%` }} transition={{ duration: 0.6, delay: i * 0.04 }} />
                </div>
                <span className={`text-xs ${i === today ? "font-bold text-white" : "text-white/65"}`}>{DAYS[i]}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-black" style={{ fontFamily: "var(--font-display)" }}>{fmtMin(total)}</span>
              <span className="text-xs text-white/50">objectif {goalH} h</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div className="h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${goalPct}%` }} transition={{ duration: 0.8 }} />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-white/70">Niveau {profile.level}</span>
              <span className="text-xs text-amber-300/90">{profile.xp.toLocaleString("fr-FR")} / {profile.xp_to_next_level.toLocaleString("fr-FR")} XP</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div className="h-full rounded-full bg-amber-400" initial={{ width: 0 }} animate={{ width: `${xpPct}%` }} transition={{ duration: 0.8 }} />
            </div>
          </div>
        </div>
      </div>
    </GlassCard>
  )
}

export default function DashboardPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<ProfileLite | null>(null)
  const [todos, setTodos] = useState<Todo[]>([])
  const [sessions, setSessions] = useState<SessionLite[]>([])
  const [goalH, setGoalH] = useState(10)
  const [exam, setExam] = useState<{ name: string; days: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    const monday = mondayOf(new Date())
    const [{ data: p }, t, { data: s }] = await Promise.all([
      supabase.from("profiles")
        .select("name, display_name, level, xp, xp_to_next_level, streak, last_session_date, onboarding_completed")
        .eq("id", user.id).single(),
      getTodos(),
      supabase.from("focus_sessions").select("duration, completed_at")
        .eq("user_id", user.id).gte("completed_at", monday.toISOString()),
    ])
    // Nouvel inscrit : parcours d'accueil d'abord
    if (p && !p.onboarding_completed && (s ?? []).length === 0) {
      router.replace("/bienvenue")
      return
    }
    setProfile(p as ProfileLite)
    setTodos(t ?? [])
    setSessions(s ?? [])
    setLoading(false)
  }

  useEffect(() => {
    getStudyProfile().then(p => {
      if (!p) return
      setGoalH(p.weeklyGoal)
      const next = p.exams[0]
      if (next) setExam({ name: next.name, days: daysUntil(next.date) })
    })
    load().catch(() => { setError("Impossible de charger tes données."); setLoading(false) })
    const refresh = () => { load().catch(() => {}) }
    window.addEventListener(XP_EVENT, refresh)
    return () => window.removeEventListener(XP_EVENT, refresh)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function completeTodo(id: string) {
    setTodos(prev => prev.map(t => (t.id === id ? { ...t, completed: true } : t)))
    try { await updateTodo(id, { completed: true }) } catch { load() }
  }

  if (loading) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-violet-400" /></div>
  if (error || !profile) return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <p className="text-white/60">{error ?? "Profil introuvable."}</p>
      <Button onClick={() => window.location.reload()}>Réessayer</Button>
    </div>
  )

  const today = localDay()
  const todaySessions = sessions.filter(s => localDay(new Date(s.completed_at)) === today)
  const todayMinutes = todaySessions.reduce((a, s) => a + s.duration, 0)
  const week = Array(7).fill(0)
  for (const s of sessions) week[(new Date(s.completed_at).getDay() + 6) % 7] += s.duration
  const streak = profile.last_session_date && (profile.last_session_date === today ||
    profile.last_session_date === localDay(new Date(Date.now() - 86400000))) ? profile.streak : 0
  const multiplier = streakMultiplier(streak)
  const firstName = (profile.display_name ?? profile.name ?? "").split(" ")[0] || "toi"

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* ── Bloc 1 : l'action principale, là où l'œil arrive en premier ── */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <GlassCard className="relative overflow-hidden p-6 sm:p-8">
          <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-brand/20 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
              <p className="text-sm text-white/60">Salut {firstName}</p>
              <h1 className="mt-1 text-2xl font-black sm:text-3xl" style={{ fontFamily: "var(--font-display)" }}>
                {todaySessions.length === 0 ? "Prêt pour ta première session ?" : `${fmtMin(todayMinutes)} de focus aujourd'hui`}
              </h1>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link href="/focus">
                  <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="flex h-14 items-center gap-3 rounded-2xl bg-brand px-7 text-base font-bold text-on-brand shadow-[0_10px_36px_color-mix(in_srgb,var(--brand)_45%,transparent)] hover:bg-brand-hover">
                    <Play className="h-5 w-5 fill-current" /> Lancer une session
                  </motion.span>
                </Link>
                <Link href="/share" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/50 hover:text-white">
                  <Share2 className="h-4 w-4" /> Partager
                </Link>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--gold)_12%,transparent)] px-3 py-1 text-gold"><Flame className="h-3.5 w-3.5" /> Série : {streak} jour{streak > 1 ? "s" : ""}</span>
                {exam && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1 text-white/75">
                    <CalendarDays className="h-3.5 w-3.5" /> {exam.name} {exam.days === 0 ? "aujourd'hui" : `dans ${exam.days} jour${exam.days > 1 ? "s" : ""}`}
                  </span>
                )}
                {multiplier > 1 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--gold)_12%,transparent)] px-3 py-1 text-gold"><Zap className="h-3.5 w-3.5" /> Bonus XP ×{multiplier.toString().replace(".", ",")}</span>
                )}
              </div>
            </div>
            <SmartQuote context={{ streak, practicedToday: todaySessions.length > 0, sessionsToday: todaySessions.length }} />
          </div>
        </GlassCard>
      </motion.div>

      {/* ── Blocs 2 et 3 : quêtes + prochaine tâche ── */}
      <div className="grid gap-5 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <DailyQuests />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <NextTask todos={todos} onDone={completeTodo} />
        </motion.div>
      </div>

      {/* ── Bloc 4 : la semaine ── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <WeekGlance week={week} goalH={goalH} profile={profile} />
      </motion.div>

      <p className="pb-4 text-center text-xs text-white/65">
        Tes habitudes, ton planning et tes stats détaillées sont dans le menu.{" "}
        <Link href="/analytics" className="inline-flex items-center gap-1 text-violet-300 hover:underline">Analyse <ArrowRight className="h-3 w-3" /></Link>
      </p>
    </div>
  )
}
