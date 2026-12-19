"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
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
import { ChapterSeal, InkBar } from "@/components/sceau"
import { CountUp, SectionTitle, Em, GapToExam } from "@/components/app-motion"
import { LOGO } from "@/lib/brand-svg"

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
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-seal">Ta journée</p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-[-0.03em] sm:text-2xl">Le reste de ta journée</h2>
        </div>
        <span className="font-display text-2xl font-bold tabular-nums text-ink">{doneCount}<span className="text-base text-ink-2">/{steps.length}</span></span>
      </div>
      <div className="mb-5 flex gap-1.5">
        {steps.map((s, i) => (
          <div key={s.key} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
            <motion.div className="h-full rounded-full bg-[linear-gradient(90deg,#ff8a2a,#e0380d)]" initial={{ width: 0 }} animate={{ width: s.done ? "100%" : "0%" }} transition={{ duration: 0.7, delay: 0.15 * i, ease: [0.22, 1, 0.36, 1] }} />
          </div>
        ))}
      </div>
      <ol className="space-y-2.5">
        {steps.map((s, i) => {
          const isNext = s === next
          return (
            <motion.li key={s.key} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i + 0.1, duration: 0.45 }}
              className={`flex items-center gap-2.5 rounded-2xl border p-3 transition-colors sm:gap-3 sm:p-3.5 ${isNext ? "border-[color-mix(in_srgb,var(--seal)_38%,transparent)] bg-[color-mix(in_srgb,var(--seal)_7%,transparent)]" : "border-line"}`}>
              {s.onDone && !s.done ? (
                <button onClick={s.onDone} aria-label={`Terminer : ${s.title}`}
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-line-strong text-ink-2 transition-colors hover:border-seal hover:text-seal">
                  <Check className="h-5 w-5" />
                </button>
              ) : (
                <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${s.done ? "bg-[linear-gradient(135deg,#ff6a2e,#e0380d_55%,#b8260a)] text-[#fff]" : "bg-surface-2 text-ink"}`}>
                  {s.done ? <Check className="h-5 w-5" /> : <s.icon className="h-5 w-5" />}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className={`font-semibold leading-snug ${s.done ? "text-ink-2 line-through decoration-[var(--line-strong)]" : "text-ink"}`}>{s.title}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-ink-2">{s.detail}</p>
              </div>
              {!s.done && (
                <Link href={s.href}
                  className={`ss-btn !min-h-10 flex-shrink-0 !gap-1 !px-3.5 text-sm ${isNext ? "ss-btn-ink" : "ss-btn-ghost"}`}>
                  {s.cta} <ArrowRight className="ss-arrow h-3.5 w-3.5" />
                </Link>
              )}
            </motion.li>
          )
        })}
      </ol>
      {!next && <p className="mt-4 text-center text-sm font-semibold text-seal">Journée bouclée. Bravo, tu peux souffler.</p>}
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
    <section aria-labelledby="semaine-titre" className="ss-dark ss-dark-bg relative isolate overflow-hidden rounded-[2rem] p-6 shadow-[0_30px_70px_-42px_rgba(0,0,0,.9)] sm:p-8">
      <div aria-hidden className="land-grain pointer-events-none absolute inset-0 -z-10" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-seal">Ta semaine</p>
          <h2 id="semaine-titre" className="mt-1 font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-[1.75rem]">
            <CountUp value={Math.round(total)} format={n => fmtMin(n)} /> de focus
          </h2>
        </div>
        <Link href="/analytics" className="ss-btn ss-btn-ghost !min-h-10 text-sm">Ma progression <ArrowRight className="ss-arrow h-3.5 w-3.5" /></Link>
      </div>
      <div className="grid gap-8 md:grid-cols-[1.5fr_1fr] md:items-end">
        <div className="flex items-end gap-2 sm:gap-3" role="img" aria-label={`Focus de la semaine : ${fmtMin(total)}`}>
          {week.map((m, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2" title={`${fmtMin(m)}`}>
              <div className="relative flex h-36 w-full items-end">
                <motion.div className="w-full rounded-t-xl rounded-b-md"
                  style={{ background: i === today ? "linear-gradient(180deg,#ffd400,#ff8a2a 45%,#e0380d)" : i < today ? "rgba(255,255,255,.26)" : "rgba(255,255,255,.07)", minHeight: 4,
                    boxShadow: i === today ? "0 0 30px -6px rgba(255,106,61,.8)" : undefined }}
                  initial={{ height: 0 }} animate={{ height: `${(m / max) * 100}%` }} transition={{ duration: 0.9, delay: 0.1 + i * 0.06, ease: [0.22, 1, 0.36, 1] }} />
              </div>
              <span className={`text-xs ${i === today ? "font-bold text-ink" : "text-ink-2"}`}>{DAYS[i]}</span>
            </div>
          ))}
        </div>
        <div className="space-y-5">
          <div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-ink">Objectif de la semaine</span>
              <span className="text-xs text-ink-2">{goalPct} % de {goalH} h</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[rgba(255,255,255,.08)]">
              <motion.div className="h-full rounded-full bg-[linear-gradient(90deg,#ff8a2a,#e0380d)]" initial={{ width: 0 }} animate={{ width: `${goalPct}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
            </div>
          </div>
          <div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-ink">Niveau {profile.level}</span>
              <span className="text-xs font-bold text-gold">{profile.xp.toLocaleString("fr-FR")} / {profile.xp_to_next_level.toLocaleString("fr-FR")} XP</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[rgba(255,255,255,.08)]">
              <motion.div className="h-full rounded-full bg-[linear-gradient(90deg,#ffe14d,#ffb000)]" initial={{ width: 0 }} animate={{ width: `${xpPct}%` }} transition={{ duration: 1, delay: 0.15, ease: [0.22, 1, 0.36, 1] }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ── Le cœur de la journée : ce que StudySeal te demande de revoir ce soir ─────
type Tonight = { chapters: Chapter[]; plan: Chapter[]; ready: number | null; daysLeft: number | null; avg: number; sealed: number }

/** La jauge du héros : un anneau en dégradé jaune → vermillon qui se remplit, le chiffre défile au centre */
function HeroRing({ pct, label }: { pct: number; label: string }) {
  const reduce = useReducedMotion()
  const r = 43, c = 2 * Math.PI * r, target = c * (1 - Math.max(0, Math.min(100, pct)) / 100)
  return (
    <div className="relative mx-auto h-44 w-44 sm:h-48 sm:w-48" role="img" aria-label={`${pct} % ${label}`}>
      <svg viewBox="0 0 100 100" aria-hidden className="ss-spin absolute inset-0 h-full w-full">
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth=".7" strokeDasharray="1.2 3.4" />
      </svg>
      <svg viewBox="0 0 100 100" aria-hidden className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="ring-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe14d" /><stop offset=".5" stopColor="#ff9f1c" /><stop offset="1" stopColor="#ff4d1f" /></linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.09)" strokeWidth="7" />
        <motion.circle cx="50" cy="50" r={r} fill="none" stroke="url(#ring-g)" strokeWidth="7" strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: reduce ? target : c }} animate={{ strokeDashoffset: target }} transition={{ duration: 1.5, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: "drop-shadow(0 0 6px rgba(255,138,42,.55))" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-[3.2rem] font-bold leading-none tracking-[-0.04em] text-[#fff]"><CountUp value={pct} duration={1.5} /><span className="text-2xl">&nbsp;%</span></span>
        <span className="mt-1.5 max-w-[7.5rem] text-[12px] font-semibold leading-tight text-[rgba(255,255,255,.7)]">{label}</span>
      </div>
    </div>
  )
}

/** Le grand bandeau vermillon : bonjour, ce qu'il y a ce soir, la jauge et les chiffres clés */
function TodayHero({ t, firstName, dateLabel, streak, multiplier, restToday, exam }: {
  t: Tonight | null; firstName: string; dateLabel: string; streak: number; multiplier: number; restToday: boolean; exam: { name: string; days: number } | null
}) {
  const reduce = useReducedMotion()
  const ease = [0.22, 1, 0.36, 1] as const
  const v = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } }
  const empty = t && !t.chapters.length
  const first = t?.plan[0]
  const minutes = (t?.plan.length ?? 0) * BLOCK
  return (
    <motion.section aria-labelledby="aujourdhui-titre"
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease }}
      className="ss-on-red ss-red-bg relative isolate overflow-hidden rounded-[2rem] p-6 shadow-[0_34px_80px_-40px_rgba(212,47,11,.85)] sm:p-9">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="land-blob-a absolute -left-24 -top-28 h-80 w-80 rounded-full bg-[#ffb02e]/40 blur-3xl" />
        <div className="land-blob-b absolute -bottom-32 right-[-5rem] h-96 w-96 rounded-full bg-[#7a1403]/45 blur-3xl" />
        <div className="land-grain absolute inset-0" />
        <svg viewBox="0 0 100 100" className="absolute -right-20 -top-24 h-[24rem] w-[24rem] opacity-[.1]">
          <path d={LOGO.top} fill="none" stroke="#fff" strokeWidth={LOGO.stroke} strokeLinecap="round" />
          <path d={LOGO.bottom} fill="none" stroke="#fff" strokeWidth={LOGO.stroke} strokeLinecap="round" />
        </svg>
      </div>

      <motion.div initial={reduce ? "show" : "hidden"} animate="show" transition={{ staggerChildren: 0.08 }}
        className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
        <div className="min-w-0">
          <motion.div variants={v} className="flex flex-wrap gap-2">
            <span className="ss-pill"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#ffd400]" />{dateLabel}</span>
            {exam && <span className="ss-pill"><CalendarDays className="h-3.5 w-3.5" aria-hidden />{exam.name} {exam.days === 0 ? "aujourd'hui" : `J-${exam.days}`}</span>}
            {restToday && <span className="ss-pill"><Moon className="h-3.5 w-3.5" aria-hidden />Jour de repos</span>}
          </motion.div>
          <motion.h1 variants={v} id="aujourdhui-titre" className="mt-5 font-display text-[clamp(2.1rem,5vw,3.6rem)] font-bold leading-[1] tracking-[-0.045em] text-[#fff]">
            {!t ? <>Salut {firstName}.</>
              : empty ? <>Salut {firstName}. <Em>Construis ton plan.</Em></>
              : t.plan.length ? <>Salut {firstName}, ce soir&nbsp;: <Em>{t.plan.length} chapitre{t.plan.length > 1 ? "s" : ""} à raviver.</Em></>
              : <>Salut {firstName}. <Em>Rien ne s&apos;efface ce soir.</Em></>}
          </motion.h1>
          <motion.p variants={v} className="mt-4 max-w-xl text-[15px] leading-relaxed text-[rgba(255,255,255,.86)] sm:text-[17px]">
            {!t ? "On calcule ce que tu es en train d'oublier…"
              : empty ? "Coche les chapitres de ton programme et la date de ton examen. Dès ce soir, StudySeal te dit quoi revoir, et dans quel ordre."
              : t.plan.length ? <>Ceux que tu es en train d&apos;oublier, les plus urgents d&apos;abord. <b className="text-[#fff]">{minutes} min</b> en tout{t.daysLeft != null && t.daysLeft > 0 ? <>, examen dans <b className="text-[#fff]">{t.daysLeft} jours</b></> : null}.</>
              : "Tout ton programme tient. Avance un chapitre nouveau, ou souffle."}
          </motion.p>
          <motion.div variants={v} className="mt-7 flex flex-wrap items-center gap-3">
            {empty ? (
              <Link href="/programme" className="ss-btn ss-btn-ink min-h-12 px-6 text-[15px]">Construire mon programme <ArrowRight className="ss-arrow h-4 w-4" /></Link>
            ) : first ? (
              <Link href={`/focus?chapitre=${first.id}`} className="ss-btn ss-btn-ink ss-shine min-h-12 max-w-full px-6 text-[15px]">
                <Play className="h-4 w-4 fill-current" /> <span className="truncate">Commencer : {first.name}</span>
              </Link>
            ) : (
              <Link href="/focus" className="ss-btn ss-btn-ink min-h-12 px-6 text-[15px]"><Play className="h-4 w-4 fill-current" /> Lancer une session</Link>
            )}
            {!empty && <Link href="/programme" className="ss-btn ss-btn-ghost min-h-12 px-5 text-[15px]"><Route className="h-4 w-4" /> Mon programme</Link>}
          </motion.div>
        </div>

        {/* La boîte d'encre : jauge + chiffres clés */}
        <motion.div variants={v} className="ss-dark relative rounded-[1.6rem] border border-[rgba(255,255,255,.1)] bg-[rgba(15,15,16,.9)] p-5 shadow-[0_30px_60px_-30px_rgba(0,0,0,.8)] backdrop-blur sm:p-6">
          {t ? (
            <>
              <HeroRing pct={t.ready ?? t.avg} label={t.ready != null ? "prêt le jour J, si tu suis le plan" : "mémoire aujourd'hui"} />
              {t.ready != null && <GapToExam today={t.avg} ready={t.ready} className="mt-4" />}
            </>
          ) : (
            <div className="mx-auto h-44 w-44 animate-pulse rounded-full border-[7px] border-[rgba(255,255,255,.08)]" />
          )}
          <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-[rgba(255,255,255,.05)] px-2 py-3">
              <dd className="flex items-center justify-center gap-1 font-display text-2xl font-bold text-[#fff]"><Flame className="h-4 w-4 text-[#ff6a3d]" aria-hidden /><CountUp value={streak} /></dd>
              <dt className="mt-0.5 text-[11px] font-semibold text-[rgba(255,255,255,.6)]">jour{streak > 1 ? "s" : ""} de série</dt>
            </div>
            <div className="rounded-2xl bg-[rgba(255,255,255,.05)] px-2 py-3">
              <dd className="font-display text-2xl font-bold text-[#fff]"><CountUp value={t?.sealed ?? 0} /><span className="text-sm text-[rgba(255,255,255,.6)]">/{t?.chapters.length ?? 0}</span></dd>
              <dt className="mt-0.5 text-[11px] font-semibold text-[rgba(255,255,255,.6)]">scellés</dt>
            </div>
            <div className="rounded-2xl bg-[rgba(255,255,255,.05)] px-2 py-3">
              <dd className="flex items-center justify-center gap-0.5 font-display text-2xl font-bold text-[#ffd400]"><Zap className="h-4 w-4" aria-hidden />×{multiplier.toString().replace(".", ",")}</dd>
              <dt className="mt-0.5 text-[11px] font-semibold text-[rgba(255,255,255,.6)]">bonus XP</dt>
            </div>
          </dl>
        </motion.div>
      </motion.div>
    </motion.section>
  )
}

/** Les chapitres du soir, en cartes : le premier est mis en avant */
function TonightList({ t }: { t: Tonight | null }) {
  if (!t || !t.plan.length) return null
  return (
    <section aria-labelledby="ce-soir-titre">
      <SectionTitle id="ce-soir-titre" kicker="Ce soir" title="Les chapitres qui s'effacent"
        action={<span className="text-sm font-semibold text-ink-2"><b className="text-ink">{t.sealed}</b> / {t.chapters.length} scellés · mémoire <b className="text-ink">{t.avg}&nbsp;%</b></span>} />
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {t.plan.map((c, i) => {
          const r = retention(c)
          const lead = i === 0
          return (
            <motion.li key={c.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.07, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
              className={`relative flex flex-col rounded-[1.4rem] p-4 sm:p-5 ${lead ? "bg-[linear-gradient(135deg,#ff6a2e,#e0380d_55%,#b8260a)] p-[1.5px] sm:p-[1.5px]" : "ss-card"}`}>
              <div className={lead ? "flex h-full flex-col rounded-[calc(1.4rem-1.5px)] bg-surface p-4 sm:p-5" : "flex h-full flex-col"}>
                <div className="flex items-start gap-3">
                  <ChapterSeal name={c.name} sealed={isSealed(c)} size={44} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-2">{c.subject}</p>
                    <p className="line-clamp-2 font-display text-[17px] font-bold leading-snug tracking-[-0.02em] text-ink">{c.name}</p>
                  </div>
                  {lead && <span className="rounded-full bg-[#d42f0b] px-2 py-0.5 text-[11px] font-bold text-[#fff]">urgent</span>}
                </div>
                <div className="mt-4 flex items-center gap-2"><InkBar r={r} className="flex-1" /><span className="text-xs font-bold tabular-nums text-ink-2">{c.last_reviewed ? `${Math.round(r * 100)} %` : "jamais vu"}</span></div>
                <Link href={`/focus?chapitre=${c.id}`}
                  className={`ss-btn mt-4 !min-h-11 w-full text-sm ${lead ? "kz-cta" : "ss-btn-ghost"}`}>
                  <Play className="h-3.5 w-3.5 fill-current" /> Réviser {BLOCK} min
                </Link>
              </div>
            </motion.li>
          )
        })}
      </ol>
    </section>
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
    <div className="mx-auto max-w-6xl space-y-7 overflow-x-clip">
      <TodayHero t={tonight} firstName={firstName} dateLabel={dateLabel} streak={streak} multiplier={multiplier} restToday={restToday} exam={exam} />

      {/* ── Rappel : série en danger ── */}
      {streakInDanger && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center gap-3 rounded-[1.4rem] border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--pop)_16%,transparent)] p-4">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#ffd400] text-[#121110]"><AlertTriangle className="h-5 w-5" /></span>
          <p className="min-w-0 flex-1 text-sm text-ink"><b>Ta série de {streak} jours est en danger.</b> Une session avant {deadline} suffit pour la garder.</p>
          <Link href="/focus" className="ss-btn ss-btn-ink !min-h-10 text-sm"><Play className="h-3.5 w-3.5 fill-current" /> 25 min</Link>
        </motion.div>
      )}

      {/* ── Ce soir : les chapitres ── */}
      <TonightList t={tonight} />

      {/* ── Le reste de la journée + jardin ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.55 }} className="min-w-0">
          <DayPlan steps={steps} />
          <div className="mt-4">
            <JustFive tasks={pending.map(t => t.title)} subjects={subjects} />
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16, duration: 0.55 }} className="flex min-w-0 flex-col gap-5">
          <GardenCard coins={coins} />
          <div className="flex-1"><DailyQuests /></div>
        </motion.div>
      </div>

      {/* ── La semaine ── */}
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22, duration: 0.6 }}>
        <WeekGlance week={week} goalH={goalH} profile={profile} />
      </motion.div>

      <div className="mx-auto max-w-2xl border-l-2 border-seal pl-4 text-ink-2">
        <SmartQuote showContext={!streakInDanger} context={{ streak, practicedToday: todaySessions.length > 0, sessionsToday: todaySessions.length }} />
      </div>
    </div>
  )
}
