"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import { useTheme } from "@/lib/theme"
import { getStudyProfile, saveWeeklyGoal } from "@/lib/study"
import { GlassCard } from "@/components/ui/glass-card"
import { MemoryProgress } from "@/components/memory-progress"
import { PageHero, Em, GlowRing, InkBox, SectionTitle } from "@/components/app-motion"
import { Sprout, Moon, Hourglass, Medal, Footprints, Sunrise, Library, AlarmClock, Trophy, Loader2, TrendingUp, TrendingDown, Clock, Zap, Target, Flame, BarChart2, CalendarDays, BookOpen, Award, Minus } from "lucide-react"
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, ReferenceLine,
} from "recharts"

// ── Palette des graphiques (validée daltonisme + contraste sur fond sombre) ──
// Palettes validées (daltonisme + contraste) pour chaque ambiance.
// Les graphiques sont dessinés en SVG, qui ne lit pas les variables CSS : on choisit donc en JS.
const PALETTES = {
  night: {
    primary: "#7ddba3", context: "#5a4a3d", goal: "rgba(251,239,224,0.5)",
    grid: "rgba(251,239,224,0.07)", axis: "rgba(251,239,224,0.55)",
    series: ["#7ddba3", "#ffc46b", "#8fb8e0", "#e6cf75"], other: "#5a4a3d",
    ramp: ["#2c5a40", "#3f7d58", "#62a77e", "#7ddba3"], empty: "rgba(251,239,224,0.06)",
  },
  day: {
    primary: "#1f7a52", context: "#c9cbbf", goal: "rgba(28,30,26,0.45)",
    grid: "rgba(28,30,26,0.08)", axis: "rgba(28,30,26,0.6)",
    series: ["#1f7a52", "#c0662a", "#3f6f9e", "#b08a1c"], other: "#b9bcb0",
    ramp: ["#a9d2b6", "#6fae86", "#3f8460", "#1f4f37"], empty: "rgba(28,30,26,0.07)",
  },
}
// Mis à jour au rendu de la page selon l'ambiance (voir AnalyticsPage)
const C = { ...PALETTES.night }

const TYPE_ORDER = ["deep-work", "pomodoro", "study", "creative"] as const
const TYPE_NAMES: Record<string, string> = {
  "deep-work": "Travail profond", pomodoro: "Pomodoro", study: "Études", creative: "Créatif",
}
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]

type Session = { duration: number; xp_earned: number; session_type: string; completed_at: string; subject: string | null }

// ── Utilitaires ──────────────────────────────────────────────────────────────
function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}
function mondayOf(d: Date) {
  const m = new Date(d); m.setHours(0, 0, 0, 0)
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7))
  return m
}
/** 90 → « 1h30 », 45 → « 45 min » */
function fmtMin(min: number) {
  const m = Math.round(min)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60), r = m % 60
  return r ? `${h}h${String(r).padStart(2, "0")}` : `${h}h`
}
const dow = (d: Date) => (d.getDay() + 6) % 7

// ── Infobulle commune ────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label, valueFormat = fmtMin }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl px-3 py-2 text-xs shadow-2xl"
      style={{ background: "var(--surface)", border: "1px solid color-mix(in srgb, var(--color-white) 12%, transparent)" }}>
      <p className="mb-1 text-white/50">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color ?? p.payload?.fill ?? C.primary }} />
          <span className="text-white/60">{p.name}</span>
          <span className="ml-auto pl-3 font-semibold text-white">{valueFormat(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

const axisProps = () => ({ stroke: C.axis, fontSize: 11, tickLine: false, axisLine: false } as const)

function Section({ icon: Icon, title, subtitle, children, delay = 0, right }: any) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <GlassCard className="p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Icon className="h-5 w-5 text-brand" />
              <h2 className="font-semibold">{title}</h2>
            </div>
            {subtitle && <p className="mt-1 text-xs text-white/50">{subtitle}</p>}
          </div>
          {right}
        </div>
        {children}
      </GlassCard>
    </motion.div>
  )
}

function Empty({ text = "Pas encore assez de sessions pour tracer une courbe." }) {
  return <div className="flex h-40 items-center justify-center text-center text-sm text-white/65">{text}</div>
}

function Delta({ now, before }: { now: number; before: number }) {
  if (before === 0 && now === 0) return null
  const diff = before === 0 ? 100 : Math.round(((now - before) / before) * 100)
  const up = diff > 0, flat = diff === 0
  const Icon = flat ? Minus : up ? TrendingUp : TrendingDown
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium ${flat ? "text-white/50" : up ? "text-green-400" : "text-red-400"}`}>
      <Icon className="h-3.5 w-3.5" />{up ? "+" : ""}{diff} % vs semaine passée
    </span>
  )
}

// ── Calendrier d'activité sur 1 an ───────────────────────────────────────────
function ActivityCalendar({ byDay }: { byDay: Map<string, number> }) {
  const [hover, setHover] = useState<{ key: string; min: number; x: number; y: number } | null>(null)
  const weeks = useMemo(() => {
    const end = new Date(); end.setHours(0, 0, 0, 0)
    const start = mondayOf(new Date(end.getTime() - 364 * 86400000))
    const cols: { date: Date; key: string; min: number; future: boolean }[][] = []
    for (let d = new Date(start); d <= end || dow(d) !== 0; d.setDate(d.getDate() + 1)) {
      if (dow(d) === 0) cols.push([])
      const key = dayKey(d)
      cols[cols.length - 1].push({ date: new Date(d), key, min: byDay.get(key) ?? 0, future: d > end })
    }
    return cols
  }, [byDay])

  const level = (min: number) => (min === 0 ? -1 : min < 30 ? 0 : min < 60 ? 1 : min < 120 ? 2 : 3)
  const activeDays = [...byDay.values()].filter(v => v > 0).length

  return (
    <div className="relative">
      <div className="overflow-x-auto pb-2">
        <div className="inline-flex flex-col gap-1">
          <div className="ml-8 flex gap-[3px] text-xs text-white/65">
            {weeks.map((w, i) => (
              <div key={i} className="w-[12px]">
                {w[0].date.getDate() <= 7 ? MONTHS[w[0].date.getMonth()] : ""}
              </div>
            ))}
          </div>
          <div className="flex gap-[3px]">
            <div className="mr-1 flex w-7 flex-col gap-[3px] text-xs text-white/65">
              {DAYS.map((d, i) => <div key={d} className="h-[12px] leading-[12px]">{i % 2 === 0 ? d : ""}</div>)}
            </div>
            {weeks.map((w, i) => (
              <div key={i} className="flex flex-col gap-[3px]">
                {w.map(cell => {
                  const l = level(cell.min)
                  return (
                    <div key={cell.key}
                      onMouseEnter={e => {
                        const r = (e.target as HTMLElement).getBoundingClientRect()
                        setHover({ key: cell.key, min: cell.min, x: r.left + r.width / 2, y: r.top })
                      }}
                      onMouseLeave={() => setHover(null)}
                      className="h-[12px] w-[12px] rounded-[3px] transition-transform hover:scale-125"
                      style={{ background: cell.future ? "transparent" : l < 0 ? C.empty : C.ramp[l] }} />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-white/50">
        <span>{activeDays} jour{activeDays > 1 ? "s" : ""} actif{activeDays > 1 ? "s" : ""} sur les 12 derniers mois</span>
        <div className="flex items-center gap-1.5">
          Moins
          <span className="h-[12px] w-[12px] rounded-[3px]" style={{ background: C.empty }} />
          {C.ramp.map(c => <span key={c} className="h-[12px] w-[12px] rounded-[3px]" style={{ background: c }} />)}
          Plus
        </div>
      </div>
      {hover && (
        <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-full rounded-lg px-2.5 py-1.5 text-xs shadow-xl"
          style={{ left: hover.x, top: hover.y - 6, background: "var(--surface)", border: "1px solid color-mix(in srgb, var(--color-white) 12%, transparent)" }}>
          <span className="font-semibold text-white">{hover.min ? fmtMin(hover.min) : "Aucune session"}</span>
          <span className="text-white/50"> · {new Date(hover.key).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}</span>
        </div>
      )}
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const { theme } = useTheme()
  Object.assign(C, PALETTES[theme])
  const [loading, setLoading] = useState(true)
  const [sessions, setSessions] = useState<Session[]>([])
  const [longestStreak, setLongestStreak] = useState(0)
  const [xpDays, setXpDays] = useState<{ day: string; amount: number }[]>([])
  const [weeklyGoal, setWeeklyGoal] = useState(10) // heures par semaine
  const goalSave = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    getStudyProfile().then(p => { if (p) setWeeklyGoal(p.weeklyGoal) })
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoading(false); return }
      const yearAgo = new Date(); yearAgo.setDate(yearAgo.getDate() - 371)
      const twoWeeks = new Date(); twoWeeks.setDate(twoWeeks.getDate() - 15)
      const [{ data }, { data: prof }, { data: xp }] = await Promise.all([
        supabase.from("focus_sessions")
          .select("duration, xp_earned, session_type, completed_at, subject")
          .eq("user_id", user.id).gte("completed_at", yearAgo.toISOString())
          .order("completed_at", { ascending: true }),
        supabase.from("profiles").select("longest_streak, streak").eq("id", user.id).single(),
        // Toute l'XP (focus, tâches, journal…), pas seulement celle des sessions
        supabase.from("xp_events").select("day, amount").eq("user_id", user.id).gte("day", dayKey(twoWeeks)),
      ])
      setXpDays((xp ?? []) as { day: string; amount: number }[])
      setSessions((data ?? []) as Session[])
      setLongestStreak(Math.max(prof?.longest_streak ?? 0, prof?.streak ?? 0))
      setLoading(false)
    }
    load()
  }, [])

  function changeGoal(v: number) {
    const g = Math.min(80, Math.max(1, v))
    setWeeklyGoal(g)
    clearTimeout(goalSave.current)
    goalSave.current = setTimeout(() => saveWeeklyGoal(g), 600)
  }

  const a = useMemo(() => {
    const now = new Date()
    const thisMon = mondayOf(now)
    const lastMon = new Date(thisMon); lastMon.setDate(lastMon.getDate() - 7)
    const byDay = new Map<string, number>()
    const hours = Array(24).fill(0)
    const weekday = Array(7).fill(0)
    const thisWeek = Array(7).fill(0), lastWeek = Array(7).fill(0)
    const byType: Record<string, number> = {}
    const bySubject: Record<string, number> = {}
    const weeks: Record<string, number> = {}
    let tw = { min: 0, n: 0, xp: 0 }, lw = { min: 0, n: 0, xp: 0 }
    let early = false
    const twelveWeeksAgo = new Date(thisMon); twelveWeeksAgo.setDate(twelveWeeksAgo.getDate() - 7 * 11)

    for (const s of sessions) {
      const d = new Date(s.completed_at)
      const start = new Date(d.getTime() - s.duration * 60000) // heure de début de la session
      byDay.set(dayKey(d), (byDay.get(dayKey(d)) ?? 0) + s.duration)
      hours[start.getHours()] += s.duration
      weekday[dow(d)] += s.duration
      byType[s.session_type] = (byType[s.session_type] ?? 0) + s.duration
      const subj = s.subject?.trim()
      if (subj) bySubject[subj] = (bySubject[subj] ?? 0) + s.duration
      if (start.getHours() < 8) early = true
      if (d >= thisMon) { thisWeek[dow(d)] += s.duration; tw.min += s.duration; tw.n++ }
      else if (d >= lastMon) { lastWeek[dow(d)] += s.duration; lw.min += s.duration; lw.n++ }
      if (d >= twelveWeeksAgo) { const k = dayKey(mondayOf(d)); weeks[k] = (weeks[k] ?? 0) + s.duration }
    }

    for (const e of xpDays) {
      const [y, m, dd] = e.day.split("-").map(Number)
      const d = new Date(y, m - 1, dd)
      if (d >= thisMon) tw.xp += e.amount
      else if (d >= lastMon) lw.xp += e.amount
    }

    const weekCurve = Array.from({ length: 12 }, (_, i) => {
      const m = new Date(twelveWeeksAgo); m.setDate(m.getDate() + i * 7)
      return { label: `${m.getDate()} ${MONTHS[m.getMonth()]}`, min: weeks[dayKey(m)] ?? 0, heures: Math.round(((weeks[dayKey(m)] ?? 0) / 60) * 100) / 100 }
    })
    const bestHour = hours.some(h => h > 0) ? hours.indexOf(Math.max(...hours)) : null
    const bestDay = weekday.some(w => w > 0) ? weekday.indexOf(Math.max(...weekday)) : null
    const types = TYPE_ORDER.map((t, i) => ({ name: TYPE_NAMES[t], min: byType[t] ?? 0, color: C.series[i] })).filter(t => t.min > 0)
    const subjSorted = Object.entries(bySubject).sort((x, y) => y[1] - x[1])
    const subjects = subjSorted.slice(0, 4).map(([name, min], i) => ({ name, min, color: C.series[i] }))
    const otherMin = subjSorted.slice(4).reduce((acc, [, m]) => acc + m, 0)
    if (otherMin > 0) subjects.push({ name: "Autres", min: otherMin, color: C.other })
    const totalMin = sessions.reduce((acc, s) => acc + s.duration, 0)
    const maxDay = Math.max(0, ...byDay.values())

    const badges = [
      { icon: Sprout, name: "Premier pas", desc: "Terminer une session", ok: sessions.length >= 1 },
      { icon: Flame, name: "Semaine parfaite", desc: "7 jours d'affilée", ok: longestStreak >= 7 },
      { icon: Moon, name: "Mois de fer", desc: "30 jours d'affilée", ok: longestStreak >= 30 },
      { icon: Hourglass, name: "10 heures", desc: "10 h de focus au total", ok: totalMin >= 600 },
      { icon: Medal, name: "Centurion", desc: "100 h de focus au total", ok: totalMin >= 6000 },
      { icon: Footprints, name: "Marathon", desc: "3 h de focus en un jour", ok: maxDay >= 180 },
      { icon: Sunrise, name: "Lève-tôt", desc: "Une session avant 8 h", ok: early },
      { icon: Library, name: "Polyvalent", desc: "3 matières travaillées", ok: Object.keys(bySubject).length >= 3 },
    ]

    return {
      byDay, weekCurve, bestHour, bestDay, types, subjects, badges, totalMin,
      hourly: hours.map((m, h) => ({ heure: `${h}h`, h, min: m })).filter(x => x.h >= 6),
      weekday: weekday.map((m, i) => ({ jour: DAYS[i], min: m, i })),
      comparison: DAYS.map((jour, i) => ({ jour, cette: thisWeek[i], passee: lastWeek[i] })),
      tw, lw,
    }
  }, [sessions, longestStreak, xpDays])

  if (loading) return (
    <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>
  )

  const goalPct = Math.min(100, Math.round((a.tw.min / 60 / weeklyGoal) * 100))
  const bestHourText = a.bestHour === null ? null
    : `${a.bestHour}h–${a.bestHour + 1}h${a.bestHour < 12 ? " (matin)" : a.bestHour < 18 ? " (après-midi)" : " (soir)"}`

  return (
    <div className="space-y-6">
      <PageHero tone="red" kicker="Ma progression" icon={BarChart2}
        title={<>Ce que tu retiens, <Em>et le travail qui l'a construit.</Em></>}
        sub="Tes minutes de focus, tes chapitres ravivés et tes séries, semaine après semaine."
        stats={[
          { value: Math.floor(a.totalMin / 60), suffix: " h", label: "de focus au total" },
          { value: a.tw.min, suffix: " min", label: "cette semaine" },
          { value: longestStreak, label: longestStreak > 1 ? "jours de suite, record" : "jour de suite, record" },
          { value: a.badges.filter(b => b.ok).length, suffix: ` / ${a.badges.length}`, label: "badges gagnés" },
        ]}>
        <InkBox className="text-center">
          <GlowRing pct={goalPct} label="de l'objectif de la semaine" />
          <p className="mx-auto mt-4 max-w-[16rem] text-sm text-[rgba(255,255,255,.78)]">{goalPct >= 100 ? "Objectif atteint. Tout ce qui vient en plus est du bonus." : `Encore ${Math.max(0, Math.round(weeklyGoal * 60 - a.tw.min))} min pour atteindre tes ${weeklyGoal} h.`}</p>
        </InkBox>
      </PageHero>

      <MemoryProgress />

      <SectionTitle kicker="Le détail" title="Ton travail" className="mb-0 pt-2" />

      {/* ── CETTE SEMAINE : le chiffre clé d'abord ── */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <GlassCard className="p-5 sm:p-6" glow="purple">
          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr_1fr_1fr] lg:items-center">
            <div>
              <p className="text-xs uppercase tracking-wider text-white/50">Cette semaine</p>
              <p className="mt-1 text-4xl font-black" style={{ fontFamily: "var(--font-display)" }}>{fmtMin(a.tw.min)}</p>
              <Delta now={a.tw.min} before={a.lw.min} />
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs text-white/50">
                  <span>Objectif : <input type="number" aria-label="Objectif en heures par semaine" value={weeklyGoal} min={1} max={80}
                    onChange={e => changeGoal(Number(e.target.value))}
                    className="w-10 rounded bg-white/[0.06] px-1 text-center text-white focus:outline-none" /> h / semaine</span>
                  <span className="font-semibold text-white/80">{goalPct} %</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div className="h-full w-full origin-left rounded-full" style={{ background: C.primary }}
                    initial={{ scaleX: 0 }} animate={{ scaleX: goalPct / 100 }} transition={{ type: "spring", bounce: 0, duration: 0.6 }} />
                </div>
              </div>
            </div>
            {[
              { icon: Target, label: "Sessions", now: a.tw.n, before: a.lw.n, fmt: (v: number) => String(v) },
              { icon: Zap, label: "XP gagnée", now: a.tw.xp, before: a.lw.xp, fmt: (v: number) => v.toLocaleString("fr-FR") },
              { icon: Clock, label: "Moyenne / jour", now: a.tw.min / Math.max(1, dow(new Date()) + 1), before: a.lw.min / 7, fmt: fmtMin },
            ].map(k => (
              <div key={k.label} className="rounded-2xl bg-white/[0.03] p-4">
                <div className="flex items-center gap-2 text-xs text-white/50"><k.icon className="h-4 w-4" />{k.label}</div>
                <p className="mt-1 text-2xl font-bold">{k.fmt(k.now)}</p>
                <p className="text-xs text-white/65">semaine passée : {k.fmt(k.before)}</p>
              </div>
            ))}
          </div>
        </GlassCard>
      </motion.div>

      {/* ── INSIGHTS ── */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: AlarmClock, label: "Ta meilleure heure pour te concentrer", value: bestHourText ?? "—" },
          { icon: CalendarDays, label: "Ton jour le plus productif", value: a.bestDay !== null ? ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"][a.bestDay] : "—" },
          { icon: Trophy, label: "Ta plus longue série", value: longestStreak ? `${longestStreak} jour${longestStreak > 1 ? "s" : ""}` : "—" },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}
            className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-5 py-4">
            <s.icon className="h-7 w-7 flex-shrink-0 text-brand" />
            <div>
              <div className="text-xs text-white/50">{s.label}</div>
              <div className="text-base font-bold text-white">{s.value}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── CALENDRIER ── */}
      <Section icon={CalendarDays} title="Ton année de focus" subtitle="Chaque case est un jour. Plus elle est claire, plus tu as travaillé." delay={0.1}>
        <ActivityCalendar byDay={a.byDay} />
      </Section>

      {/* ── COMPARAISON SEMAINES ── */}
      <Section icon={BarChart2} title="Cette semaine vs semaine passée" delay={0.15}
        right={
          <div className="flex items-center gap-4 text-xs text-white/60">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.primary }} />Cette semaine</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: C.context }} />Semaine passée</span>
            <span className="flex items-center gap-1.5"><span className="h-px w-4 border-t border-dashed border-white/60" />Objectif / jour</span>
          </div>
        }>
        {a.tw.n + a.lw.n === 0 ? <Empty /> : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={a.comparison} barGap={2} barCategoryGap="25%">
              <CartesianGrid vertical={false} stroke={C.grid} />
              <XAxis dataKey="jour" {...axisProps()} />
              <YAxis {...axisProps()} width={48} allowDecimals={false} tickFormatter={v => fmtMin(v)} />
              <Tooltip cursor={{ fill: C.grid }} content={<ChartTooltip />} />
              <ReferenceLine y={(weeklyGoal * 60) / 7} stroke={C.goal} strokeDasharray="4 4" ifOverflow="extendDomain" />
              <Bar dataKey="passee" name="Semaine passée" fill={C.context} radius={[4, 4, 0, 0]} />
              <Bar dataKey="cette" name="Cette semaine" fill={C.primary} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </Section>

      {/* ── COURBE 12 SEMAINES ── */}
      <Section icon={TrendingUp} title="Heures de focus par semaine" subtitle="Les 12 dernières semaines, avec ton objectif en pointillés" delay={0.2}>
        {a.weekCurve.every(w => w.min === 0) ? <Empty /> : (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={a.weekCurve}>
              <defs>
                <linearGradient id="ffArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.primary} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={C.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={C.grid} />
              <XAxis dataKey="label" {...axisProps()} interval="preserveStartEnd" />
              <YAxis {...axisProps()} width={36} tickFormatter={v => `${v}h`} />
              <Tooltip cursor={{ stroke: C.axis }} content={<ChartTooltip valueFormat={(v: number) => fmtMin(v * 60)} />} />
              <ReferenceLine y={weeklyGoal} stroke={C.goal} strokeDasharray="4 4" ifOverflow="extendDomain"
                label={{ value: `Objectif ${weeklyGoal}h`, position: "insideTopRight", fill: C.axis, fontSize: 11 }} />
              <Area type="monotone" dataKey="heures" name="Focus" stroke={C.primary} strokeWidth={2}
                fill="url(#ffArea)" dot={false} activeDot={{ r: 5, stroke: theme === "day" ? "#ffffff" : "#1a1e1a", strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ── MEILLEURE HEURE ── */}
        <Section icon={Clock} title="Quand tu te concentres le mieux"
          subtitle={bestHourText ? `Ton pic : ${bestHourText}. Place tes matières difficiles sur ce créneau.` : undefined} delay={0.25}>
          {a.bestHour === null ? <Empty /> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={a.hourly} barCategoryGap="15%">
                <CartesianGrid vertical={false} stroke={C.grid} />
                <XAxis dataKey="heure" {...axisProps()} interval={2} />
                <YAxis {...axisProps()} width={48} allowDecimals={false} tickFormatter={v => fmtMin(v)} />
                <Tooltip cursor={{ fill: C.grid }} content={<ChartTooltip />} />
                <Bar dataKey="min" name="Focus" radius={[4, 4, 0, 0]}>
                  {a.hourly.map(e => <Cell key={e.h} fill={e.h === a.bestHour ? C.primary : C.context} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Section>

        {/* ── JOURS ── */}
        <Section icon={Flame} title="Tes jours les plus productifs" delay={0.3}>
          {a.bestDay === null ? <Empty /> : (
            <div className="space-y-3">
              {a.weekday.map(d => {
                const max = Math.max(...a.weekday.map(x => x.min))
                const best = d.i === a.bestDay
                return (
                  <div key={d.jour} className="flex items-center gap-3">
                    <span className={`w-8 text-xs font-medium ${best ? "text-white" : "text-white/50"}`}>{d.jour}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                      <motion.div className="h-full w-full origin-left rounded-full" style={{ background: best ? C.primary : C.context }}
                        initial={{ scaleX: 0 }} animate={{ scaleX: max ? d.min / max : 0 }} transition={{ type: "spring", bounce: 0, duration: 0.6 }} />
                    </div>
                    <span className="w-14 text-right text-xs text-white/60">{fmtMin(d.min)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </Section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ── PAR MATIÈRE ── */}
        <Section icon={BookOpen} title="Par matière" subtitle="Choisis ta matière avant chaque session pour la voir ici" delay={0.35}>
          {a.subjects.length === 0 ? <Empty text="Aucune matière renseignée pour l'instant." /> : <Distribution items={a.subjects} />}
        </Section>
        {/* ── PAR TYPE ── */}
        <Section icon={Target} title="Par type de session" delay={0.4}>
          {a.types.length === 0 ? <Empty /> : <Distribution items={a.types} />}
        </Section>
      </div>

      {/* ── SUCCÈS ── */}
      <Section icon={Award} title="Succès" subtitle={`${a.badges.filter(b => b.ok).length} / ${a.badges.length} débloqués`} delay={0.45}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {a.badges.map(b => (
            <div key={b.name} className={`rounded-2xl border p-4 text-center transition ${b.ok ? "border-brand/30 bg-brand/[0.07]" : "border-white/[0.06] bg-white/[0.02] opacity-50 grayscale"}`}>
              <b.icon className={`mx-auto h-8 w-8 ${b.ok ? "text-brand" : "text-white/50"}`} />
              <div className="mt-2 text-sm font-semibold">{b.name}</div>
              <div className="text-xs text-white/50">{b.desc}</div>
              {b.ok && <div className="mt-1.5 text-xs font-semibold text-green-400">✓ Débloqué</div>}
            </div>
          ))}
        </div>
      </Section>
    </div>
  )
}

/** Barre empilée + légende avec valeurs (lisible même sans distinguer les couleurs) */
function Distribution({ items }: { items: { name: string; min: number; color: string }[] }) {
  const total = items.reduce((acc, i) => acc + i.min, 0)
  return (
    <div>
      <div className="flex h-4 gap-[2px] overflow-hidden rounded-full">
        {items.map(i => (
          <motion.div key={i.name} title={`${i.name} : ${fmtMin(i.min)}`} style={{ background: i.color }}
            initial={{ width: 0 }} animate={{ width: `${(i.min / total) * 100}%` }} transition={{ duration: 0.8 }} />
        ))}
      </div>
      <div className="mt-4 space-y-2">
        {items.map(i => (
          <div key={i.name} className="flex items-center gap-3 text-sm">
            <span className="h-3 w-3 flex-shrink-0 rounded-sm" style={{ background: i.color }} />
            <span className="flex-1 truncate text-white/80">{i.name}</span>
            <span className="text-white/60">{fmtMin(i.min)}</span>
            <span className="w-12 text-right font-semibold text-white">{Math.round((i.min / total) * 100)} %</span>
          </div>
        ))}
      </div>
    </div>
  )
}
