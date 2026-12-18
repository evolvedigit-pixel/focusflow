"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import { Loader2, Play, Check, ArrowRight, CalendarDays, Flame, Zap, Flower2, Timer, ListChecks, AlertTriangle, Moon, Route } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
import { Button } from "@/components/ui/button"
import { SmartQuote } from "@/components/smart-quote"
import { GardenCard } from "@/components/garden-card"
import { DailyQuests } from "@/components/daily-quests"
import { getTodos, updateTodo, type Todo } from "@/lib/db"
import { streakMultiplier, localDay, studyDay, XP_EVENT } from "@/lib/xp"
import { usePrefs, effectiveStreak, isRestDay } from "@/lib/prefs"
import { JustFive } from "@/components/just-five"
import { createClient } from "@/lib/supabase/client"
import { getStudyProfile, daysUntil } from "@/lib/study"
import { coinsFor } from "@/lib/town"
import { getProgramme } from "@/lib/programme"
import { planToday, projection, isSealed, retention, memoryAvg, BLOCK, type Chapter } from "@/lib/memoire"
import { ChapterSeal, InkBar, ReadinessRing } from "@/components/sceau"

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

// ── Le plan du jour : 3 étapes, cochées automatiquement ───────────────────
type Step = { key: string; icon: typeof Timer; title: string; detail: string; done: boolean; href: string; cta: string; onDone?: () => void }

function DayPlan({ steps }: { steps: Step[] }) {
  const doneCount = steps.filter(s => s.done).length
  const next = steps.find(s => !s.done)
  return (
    <GlassCard className="p-5 sm:p-6" hover={false}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold">Le reste de ta journée</h2>
        <span className="text-sm font-semibold text-white/70">{doneCount}/{steps.length}</span>
      </div>
      <div className="mb-5 flex gap-1.5">
        {steps.map(s => <div key={s.key} className={`h-1.5 flex-1 rounded-full ${s.done ? "bg-brand" : "bg-white/[0.08]"}`} />)}
      </div>
      <ol className="space-y-2.5">
        {steps.map(s => {
          const isNext = s === next
          return (
            <li key={s.key}
              className={`flex items-center gap-2.5 rounded-2xl border p-3 transition-colors sm:gap-3 sm:p-3.5 ${isNext ? "border-[color-mix(in_srgb,var(--brand)_40%,transparent)] bg-[color-mix(in_srgb,var(--brand)_9%,transparent)]" : "border-line bg-white/[0.02]"}`}>
              {s.onDone && !s.done ? (
                <button onClick={s.onDone} aria-label={`Terminer : ${s.title}`}
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-white/25 text-white/50 hover:border-green-400 hover:text-green-400">
                  <Check className="h-5 w-5" />
                </button>
              ) : (
                <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${s.done ? "bg-green-500/15 text-green-400" : "bg-white/[0.06] text-white/75"}`}>
                  {s.done ? <Check className="h-5 w-5" /> : <s.icon className="h-5 w-5" />}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className={`font-semibold leading-snug ${s.done ? "text-white/55 line-through decoration-white/30" : ""}`}>{s.title}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-white/60">{s.detail}</p>
              </div>
              {!s.done && (
                <Link href={s.href}
                  className={`flex flex-shrink-0 items-center gap-1 rounded-xl px-2.5 py-2 text-sm font-semibold sm:gap-1.5 sm:px-3.5 ${isNext ? "bg-brand text-on-brand hover:bg-brand-hover" : "text-white/75 hover:bg-white/[0.06]"}`}>
                  {s.cta} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </li>
          )
        })}
      </ol>
      {!next && <p className="mt-4 text-center text-sm font-medium text-gold">Journée bouclée. Bravo, tu peux souffler.</p>}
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
        <Link href="/analytics" className="text-xs text-white/50 hover:text-white">Ma progression →</Link>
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
              <span className="text-xs font-bold text-gold">{profile.xp.toLocaleString("fr-FR")} / {profile.xp_to_next_level.toLocaleString("fr-FR")} XP</span>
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

// ── Le cœur de la journée : ce que StudySeal te demande de revoir ce soir ─────
type Tonight = { chapters: Chapter[]; plan: Chapter[]; ready: number | null; daysLeft: number | null; avg: number; sealed: number }

function TonightCard({ t }: { t: Tonight | null }) {
  if (!t) return <GlassCard className="h-[260px] animate-pulse p-6" hover={false}><span className="sr-only">Chargement</span></GlassCard>
  if (!t.chapters.length) {
    return (
      <GlassCard className="p-6 sm:p-7" hover={false}>
        <p className="text-sm font-bold uppercase tracking-wider text-seal">Première étape</p>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">Dis à StudySeal ce que tu dois savoir.</h2>
        <p className="mt-2 max-w-md text-ink-2">Coche les chapitres de ton programme et la date de ton examen. Dès ce soir, StudySeal te dit quoi revoir, et dans quel ordre.</p>
        <Link href="/programme" className="kz-cta mt-5 inline-flex min-h-12 items-center gap-2 rounded-2xl px-5 font-bold">Construire mon programme <ArrowRight className="h-4 w-4" /></Link>
      </GlassCard>
    )
  }
  const minutes = t.plan.length * BLOCK
  return (
    <GlassCard className="p-5 sm:p-6" hover={false}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {t.ready != null ? <ReadinessRing pct={t.ready} size={120} /> : <ReadinessRing pct={t.avg} size={120} label="mémoire aujourd'hui" />}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold uppercase tracking-wider text-seal">Ce soir</p>
          <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">
            {t.plan.length ? `${t.plan.length} chapitre${t.plan.length > 1 ? "s" : ""} à raviver · ${minutes} min` : "Rien ne s'efface ce soir."}
          </h2>
          <p className="mt-1.5 text-sm text-ink-2">
            {t.plan.length ? "Ceux que tu es en train d'oublier, les plus urgents d'abord." : "Tout ton programme tient. Avance un chapitre nouveau, ou souffle."}
            {t.daysLeft != null && t.daysLeft > 0 && <> Examen dans <b className="text-ink">{t.daysLeft} jours</b>.</>}
          </p>
        </div>
      </div>
      {t.plan.length > 0 && (
        <ol className="mt-5 space-y-2">
          {t.plan.map((c, i) => {
            const r = retention(c)
            return (
              <li key={c.id} className={`flex items-center gap-3 rounded-2xl border p-3 ${i === 0 ? "border-[color-mix(in_srgb,var(--seal)_35%,transparent)] bg-[color-mix(in_srgb,var(--seal)_6%,transparent)]" : "border-line"}`}>
                <ChapterSeal name={c.name} sealed={isSealed(c)} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink-2">{c.subject}</p>
                  <p className="truncate font-bold text-ink">{c.name}</p>
                  <div className="mt-1.5 flex items-center gap-2"><InkBar r={r} className="max-w-[160px] flex-1" /><span className="text-xs font-bold tabular-nums text-ink-2">{c.last_reviewed ? `${Math.round(r * 100)} % retenu` : "jamais vu"}</span></div>
                </div>
                <Link href={`/focus?chapitre=${c.id}`}
                  className={`inline-flex min-h-11 flex-shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-bold ${i === 0 ? "kz-cta" : "border-2 border-line text-ink hover:border-ink"}`}>
                  <Play className="h-3.5 w-3.5 fill-current" /> <span className="hidden sm:inline">Réviser</span> {BLOCK} min
                </Link>
              </li>
            )
          })}
        </ol>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-sm">
        <span className="flex items-center gap-4 font-semibold text-ink-2">
          <span><b className="text-ink">{t.sealed}</b> / {t.chapters.length} scellés</span>
          <span>Mémoire <b className="text-ink">{t.avg}&nbsp;%</b></span>
        </span>
        <Link href="/programme" className="inline-flex min-h-11 items-center gap-1 font-bold text-brand hover:underline">Mon programme <ArrowRight className="h-3.5 w-3.5" /></Link>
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
  const [coins, setCoins] = useState(0)
  const [tasksToday, setTasksToday] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { prefs } = usePrefs()
  const [subjects, setSubjects] = useState<string[]>([])
  const [tonight, setTonight] = useState<Tonight | null>(null)

  async function load() {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    const monday = mondayOf(new Date())
    const [{ data: p }, t, { data: s }, { data: g }, { count: tasksDone }] = await Promise.all([
      supabase.from("profiles")
        .select("name, display_name, level, xp, xp_to_next_level, streak, last_session_date, onboarding_completed")
        .eq("id", user.id).single(),
      getTodos(),
      supabase.from("focus_sessions").select("duration, completed_at")
        .eq("user_id", user.id).gte("completed_at", monday.toISOString()),
      supabase.rpc("town_balance"),
      supabase.from("xp_events").select("id", { count: "exact", head: true }).in("source", ["task", "daily"]).eq("day", localDay()),
    ])
    // Nouvel inscrit : parcours d'accueil d'abord
    if (p && !p.onboarding_completed && (s ?? []).length === 0) {
      router.replace("/bienvenue")
      return
    }
    setProfile(p as ProfileLite)
    setTodos(t ?? [])
    setSessions(s ?? [])
    setCoins((g as number | null) ?? 0); setTasksToday(tasksDone ?? 0)
    setLoading(false)
  }

  useEffect(() => {
    getProgramme().then(p => {
      if (!p) return
      const proj = projection(p.chapters, p.dailyMinutes, p.examDate)
      setTonight({
        chapters: p.chapters, plan: planToday(p.chapters, p.dailyMinutes, p.examDate),
        ready: proj?.readyPct ?? null, daysLeft: proj?.daysLeft ?? null,
        avg: memoryAvg(p.chapters), sealed: p.chapters.filter(c => isSealed(c)).length,
      })
    }).catch(() => setTonight({ chapters: [], plan: [], ready: null, daysLeft: null, avg: 0, sealed: 0 }))
  }, [])

  useEffect(() => {
    getStudyProfile().then(p => {
      if (!p) return
      setGoalH(p.weeklyGoal)
      setSubjects(p.subjects)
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
    setTasksToday(n => n + 1)
    try { await updateTodo(id, { completed: true }) } catch { load() }
  }

  if (loading) return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>
  if (error || !profile) return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <p className="text-white/60">{error ?? "Profil introuvable."}</p>
      <Button onClick={() => window.location.reload()}>Réessayer</Button>
    </div>
  )

  const today = localDay()
  const todaySessions = sessions.filter(s => studyDay(s.completed_at) === today)
  const todayMinutes = todaySessions.reduce((a, s) => a + s.duration, 0)
  const week = Array(7).fill(0)
  for (const s of sessions) week[(new Date(s.completed_at).getDay() + 6) % 7] += s.duration
  const streak = effectiveStreak(profile.streak, profile.last_session_date, today, prefs.restDays)
  const restToday = isRestDay(today, prefs.restDays)
  const multiplier = streakMultiplier(streak)
  const firstName = (profile.display_name ?? profile.name ?? "").split(" ")[0] || "toi"

  const dailyGoal = Math.max(15, Math.round((goalH * 60 / 7) / 5) * 5)
  const pending = todos.filter(t => !t.completed)
  const order = { high: 0, medium: 1, low: 2 } as Record<string, number>
  pending.sort((a, b) => (order[a.priority] ?? 1) - (order[b.priority] ?? 1))
  const nextTask = pending[0]
  const doneTodayTasks = tasksToday > 0

  const steps: Step[] = [
    {
      key: "focus", icon: Timer, href: "/focus", cta: "Lancer",
      title: todayMinutes >= dailyGoal ? `${fmtMin(todayMinutes)} de focus` : `${fmtMin(dailyGoal)} de focus`,
      detail: todayMinutes >= dailyGoal ? "Objectif du jour atteint" : todayMinutes > 0 ? `${fmtMin(todayMinutes)} faites · encore ${fmtMin(dailyGoal - todayMinutes)}` : `Ton objectif : ${goalH} h par semaine`,
      done: todayMinutes >= dailyGoal,
    },
    nextTask ? {
      key: "task", icon: ListChecks, href: "/tasks", cta: "Voir",
      title: nextTask.title, detail: `${PRIORITY_LABEL[nextTask.priority] ?? "Tâche"} · +${PRIORITY_XP[nextTask.priority] ?? 25} XP`,
      done: false, onDone: () => completeTodo(nextTask.id),
    } : {
      key: "task", icon: ListChecks, href: "/tasks", cta: "Ajouter",
      title: doneTodayTasks ? "Tâches terminées" : "Note une tâche à faire", detail: doneTodayTasks ? "Plus rien en attente" : "Un devoir, un exposé, un chapitre…",
      done: doneTodayTasks,
    },
    {
      key: "garden", icon: Flower2, href: "/jardin", cta: "Voir",
      title: todayMinutes > 0 ? "Ton jardin a reçu des pièces" : "Gagne des pièces pour ton jardin",
      detail: todayMinutes > 0 ? `Tu as ${coins.toLocaleString("fr-FR")} pièces : passe à la boutique` : `Une session de 25 min rapporte ${coinsFor(25)} pièces`,
      done: todayMinutes > 0,
    },
  ]

  const hour = new Date().getHours()
  const streakInDanger = streak > 0 && todaySessions.length === 0 && (hour >= 17 || hour < prefs.dayEnd) && !restToday
  const deadline = prefs.dayEnd > 0 ? `${prefs.dayEnd} h du matin` : "minuit"
  const rawDate = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
  const dateLabel = rawDate.charAt(0).toUpperCase() + rawDate.slice(1)

  return (
    <div className="mx-auto max-w-5xl space-y-5 overflow-x-clip">
      {/* ── En-tête ── */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-white/65">{dateLabel}</p>
          <h1 className="mt-0.5 text-3xl font-black sm:text-4xl" style={{ fontFamily: "var(--font-display)" }}>Salut {firstName}</h1>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--gold)_12%,transparent)] px-3 py-1.5 font-semibold text-gold"><Flame className="h-3.5 w-3.5" /> {streak} jour{streak > 1 ? "s" : ""}</span>
          {restToday && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1.5 font-semibold text-white/80"><Moon className="h-3.5 w-3.5" /> Jour de repos</span>
          )}
          {multiplier > 1 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--gold)_12%,transparent)] px-3 py-1.5 font-semibold text-gold"><Zap className="h-3.5 w-3.5" /> XP ×{multiplier.toString().replace(".", ",")}</span>
          )}
          {exam && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1.5 font-semibold text-white/80">
              <CalendarDays className="h-3.5 w-3.5" /> {exam.name} {exam.days === 0 ? "aujourd'hui" : `J-${exam.days}`}
            </span>
          )}
        </div>
      </motion.div>

      {/* ── Rappel : série en danger ── */}
      {streakInDanger && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--gold)_12%,transparent)] p-4">
          <AlertTriangle className="h-5 w-5 flex-shrink-0 text-gold" />
          <p className="flex-1 text-sm"><b>Ta série de {streak} jours est en danger.</b> Une session avant {deadline} suffit pour la garder.</p>
          <Link href="/focus" className="flex flex-shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-sm font-semibold text-on-brand"><Play className="h-3.5 w-3.5 fill-current" /> 25 min</Link>
        </motion.div>
      )}

      {/* ── Ce soir : le plan de révision ── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}>
        <TonightCard t={tonight} />
      </motion.div>

      {/* ── Le reste de la journée + jardin ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="min-w-0">
          <DayPlan steps={steps} />
          <div className="mt-4">
            <JustFive tasks={pending.map(t => t.title)} subjects={subjects} />
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="flex min-w-0 flex-col gap-5">
          <GardenCard coins={coins} />
          <div className="flex-1"><DailyQuests /></div>
          <div className="border-l-2 border-line pl-4 text-ink-2">
            <SmartQuote showContext={!streakInDanger} context={{ streak, practicedToday: todaySessions.length > 0, sessionsToday: todaySessions.length }} />
          </div>
        </motion.div>
      </div>

      {/* ── La semaine ── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <WeekGlance week={week} goalH={goalH} profile={profile} />
      </motion.div>
    </div>
  )
}
