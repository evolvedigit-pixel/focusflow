"use client"

// Démos de la page d'accueil, branchées sur le vrai moteur (lib/memoire.ts).
// Le temps est accéléré : 1 seconde = 1 journée.

import { useEffect, useMemo, useState } from "react"
import { Pause, Play, RotateCcw } from "lucide-react"
import {
  type Chapter, type Rating, retention, memState, nextStability, planToday, projection, PROGRAMMES, START, BLOCK, STATE_LABEL,
} from "@/lib/memoire"

const DAY = 86_400_000
// Date fixe : la démo est identique au serveur et dans le navigateur
const T0 = Date.UTC(2027, 0, 11, 18)
const iso = (t: number) => new Date(t).toISOString()
const ago = (d: number) => iso(T0 - d * DAY)

const SEED: Chapter[] = [
  { id: "m1", subject: "Maths", name: "Suites", stability: 6, last_reviewed: ago(2), reviews: 2 },
  { id: "m2", subject: "Maths", name: "Dérivation", stability: 3, last_reviewed: ago(5), reviews: 1 },
  { id: "m3", subject: "Maths", name: "Logarithme", stability: 2, last_reviewed: ago(4), reviews: 1 },
  { id: "p1", subject: "Philo", name: "La conscience", stability: 9, last_reviewed: ago(1), reviews: 3 },
  { id: "p2", subject: "Philo", name: "La liberté", stability: 2.5, last_reviewed: ago(6), reviews: 1 },
  { id: "p3", subject: "Philo", name: "Le travail", stability: 1, last_reviewed: null, reviews: 0 },
  { id: "s1", subject: "SVT", name: "Brassage génétique", stability: 10, last_reviewed: ago(2), reviews: 3 },
  { id: "s2", subject: "SVT", name: "Glycémie", stability: 3, last_reviewed: ago(3), reviews: 1 },
  { id: "s3", subject: "SVT", name: "Climats passés", stability: 1, last_reviewed: null, reviews: 0 },
  { id: "c1", subject: "Physique", name: "Cinétique", stability: 4, last_reviewed: ago(8), reviews: 2 },
  { id: "c2", subject: "Physique", name: "Lois de Newton", stability: 12, last_reviewed: ago(3), reviews: 3 },
  { id: "c3", subject: "Physique", name: "Circuit RC", stability: 1.5, last_reviewed: ago(2), reviews: 1 },
]
const EXAM_DAYS = 120

export const TONE: Record<ReturnType<typeof memState>, { bar: string; chip: string }> = {
  solide: { bar: "bg-brand", chip: "bg-brand-soft text-brand" },
  fragile: { bar: "bg-gold", chip: "bg-gold-soft text-gold" },
  oublie: { bar: "bg-ink-fade", chip: "bg-muted text-ink-2" },
  nouveau: { bar: "bg-line", chip: "border border-dashed border-line-strong text-ink-2" },
}

function useReducedMotion() {
  const [r, setR] = useState(false)
  useEffect(() => { setR(window.matchMedia("(prefers-reduced-motion: reduce)").matches) }, [])
  return r
}

/** La carte de mémoire : chaque chapitre se vide jour après jour ; un clic le fait revoir */
export function MemoryMap() {
  const reduced = useReducedMotion()
  const [chs, setChs] = useState(SEED)
  const [day, setDay] = useState(0)
  const [playing, setPlaying] = useState(true)
  const run = playing && !reduced && day < 60

  useEffect(() => {
    if (!run) return
    const id = setInterval(() => setDay(d => d + 1), 1000)
    return () => clearInterval(id)
  }, [run])

  const now = T0 + day * DAY
  const examDate = new Date(T0 + EXAM_DAYS * DAY).toISOString().slice(0, 10)
  const plan = planToday(chs, 50, examDate, now)
  const avg = Math.round((chs.reduce((n, c) => n + retention(c, now), 0) / chs.length) * 100)

  const review = (id: string) => setChs(cs => cs.map(c => c.id !== id ? c : {
    ...c, stability: nextStability(c, "moyen", now), last_reviewed: iso(now), reviews: c.reviews + 1,
  }))
  const reset = () => { setChs(SEED); setDay(0); setPlaying(true) }

  return (
    <div className="rounded-[28px] border-2 border-line bg-surface shadow-[var(--shadow)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-line px-5 py-3.5">
        <div>
          <p className="font-display text-lg font-bold text-ink">Ta mémoire, chapitre par chapitre</p>
          <p className="text-sm text-ink-2">Démo en accéléré · 1 seconde = 1 jour</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-surface-2 px-3 py-1.5 text-sm font-extrabold tabular-nums text-ink">Bac J-{Math.max(0, EXAM_DAYS - day)}</span>
          <button onClick={() => setPlaying(p => !p)} disabled={reduced || day >= 60} aria-label={run ? "Mettre la démo en pause" : "Reprendre la démo"}
            className="kz-btn inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-line text-ink disabled:opacity-40">
            {run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button onClick={reset} aria-label="Recommencer la démo" className="kz-btn inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-line text-ink">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-3 sm:p-4" aria-label="Chapitres : touche un chapitre pour le revoir">
        {chs.map(c => {
          const r = retention(c, now), st = memState(c, now)
          return (
            <li key={c.id}>
              <button onClick={() => review(c.id)} aria-label={`Revoir ${c.subject}, ${c.name} : ${STATE_LABEL[st]}, ${Math.round(r * 100)} % retenu`}
                className="kz-btn group w-full rounded-2xl border-2 border-line bg-[var(--paper)] p-3 text-left hover:border-ink">
                <span className="flex items-center justify-between gap-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink-2">
                  {c.subject}<span className="tabular-nums">{st === "nouveau" ? "—" : `${Math.round(r * 100)} %`}</span>
                </span>
                <span className="mt-1 block truncate font-bold text-ink">{c.name}</span>
                <span className="mt-2 block h-2 overflow-hidden rounded-full bg-muted">
                  <span className={`block h-full rounded-full transition-[width] duration-700 ${TONE[st].bar}`} style={{ width: `${Math.max(st === "nouveau" ? 0 : 4, r * 100)}%` }} />
                </span>
                <span className="mt-2 hidden text-xs font-bold text-ink-2 group-hover:block group-focus-visible:block">Toucher pour revoir</span>
              </button>
            </li>
          )
        })}
      </ul>

      <div className="grid gap-3 border-t-2 border-line px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-ink-2">Ce soir · {plan.length * BLOCK} min</p>
          <p className="mt-1 truncate text-[15px] font-bold text-ink">{plan.map(c => `${c.subject} · ${c.name}`).join("  →  ") || "Rien d'urgent, profites-en"}</p>
        </div>
        <p className={`rounded-2xl px-4 py-2 text-sm font-bold ${avg >= 60 ? "bg-brand-soft text-brand" : avg >= 35 ? "bg-gold-soft text-gold" : TONE.oublie.chip}`}>
          Mémoire du programme : <span className="font-display text-xl tabular-nums">{avg} %</span>
        </p>
      </div>
    </div>
  )
}

/** Noter un chapitre : on voit quand StudySeal le remontra */
export function RatingDemo() {
  const base = { stability: 4, last_reviewed: ago(6) }
  const [r, setR] = useState<Rating>("moyen")
  const s = nextStability(base, r, T0)
  const days = Math.max(1, Math.round(-s * Math.log(0.8)))
  const label: Record<Rating, string> = { dur: "Dur", moyen: "Moyen", facile: "Facile" }
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">Philo · <b className="text-ink">La liberté</b>, c'était comment ?</p>
      <div className="grid grid-cols-3 gap-2">
        {(["dur", "moyen", "facile"] as Rating[]).map(k => (
          <button key={k} onClick={() => setR(k)} aria-pressed={r === k}
            className={`kz-btn min-h-11 rounded-xl border-2 text-sm font-extrabold ${r === k ? "border-ink bg-ink text-[var(--paper)]" : "border-line text-ink-2 hover:border-line-strong"}`}>{label[k]}</button>
        ))}
      </div>
      <p className="rounded-xl bg-surface-2 px-3 py-2.5 text-sm text-ink-2" aria-live="polite">
        StudySeal te le remontre dans <b className="text-ink">{days} jour{days > 1 ? "s" : ""}</b>, juste avant que tu l'oublies.
      </p>
    </div>
  )
}

/** Le plan du soir, tel qu'il apparaît dans l'appli */
export function TonightCard() {
  const rows: [string, string, keyof typeof TONE][] = [["Philo", "La liberté", "oublie"], ["Maths", "Logarithme", "fragile"], ["SVT", "Climats passés", "nouveau"]]
  return (
    <ol className="space-y-2">
      {rows.map(([s, n, st], i) => (
        <li key={n} className="flex items-center gap-3 rounded-xl border-2 border-line bg-surface p-3">
          <span className="font-display text-sm font-bold tabular-nums text-ink-2">{i + 1}</span>
          <span className="min-w-0 flex-1"><span className="block text-xs font-bold text-ink-2">{s} · 25 min</span><b className="block truncate text-ink">{n}</b></span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${TONE[st].chip}`}>{STATE_LABEL[st]}</span>
        </li>
      ))}
    </ol>
  )
}

/** Cocher son programme */
export function ProgramCard() {
  const subjects = PROGRAMMES.filter(p => ["Maths", "Philosophie", "SVT", "Physique-chimie", "SES", "HGGSP"].includes(p.subject))
  const [on, setOn] = useState<string[]>(["Maths", "Philosophie", "SVT"])
  const count = subjects.filter(p => on.includes(p.subject)).reduce((n, p) => n + p.chapters.length, 0)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {subjects.map(p => {
          const sel = on.includes(p.subject)
          return (
            <button key={p.subject} aria-pressed={sel} onClick={() => setOn(o => sel ? o.filter(x => x !== p.subject) : [...o, p.subject])}
              className={`kz-btn min-h-11 rounded-xl border-2 px-3 text-sm font-extrabold ${sel ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-2 hover:border-line-strong"}`}>{p.subject}</button>
          )
        })}
      </div>
      <p className="text-sm text-ink-2" aria-live="polite"><b className="text-ink">{count} chapitres</b> du programme de Terminale, déjà prêts. Tu ajoutes les tiens en un clic.</p>
    </div>
  )
}

/** Combien de minutes par jour, pour être prêt le jour J ? */
export function ProjectionSlider() {
  const [min, setMin] = useState(40)
  const sample = useMemo<Chapter[]>(() => PROGRAMMES.slice(0, 4).flatMap(p => p.chapters.map((n, i) => {
    const s = START[i % 3 === 0 ? "maitrise" : i % 3 === 1 ? "moyen" : "pasvu"]
    return { id: p.subject + n, subject: p.subject, name: n, stability: s.stability, last_reviewed: s.daysAgo == null ? null : ago(s.daysAgo), reviews: 0 }
  })), [])
  const examDate = new Date(T0 + 150 * DAY).toISOString().slice(0, 10)
  const proj = useMemo(() => projection(sample, min, examDate, T0), [sample, min, examDate])
  const pct = proj?.readyPct ?? 0
  return (
    <div className="rounded-[28px] border-2 border-line bg-surface p-6 sm:p-8">
      <label htmlFor="minutes" className="flex items-baseline justify-between gap-4 font-bold text-ink">
        Tu révises chaque jour
        <span className="font-display text-3xl tabular-nums">{min} min</span>
      </label>
      <input id="minutes" type="range" min={20} max={90} step={5} value={min} onChange={e => setMin(+e.target.value)}
        className="mt-4 h-11 w-full cursor-pointer accent-[var(--brand)]" />
      <div className="mt-6 flex items-end justify-between gap-4">
        <p className="max-w-[14rem] text-ink-2">Le jour du bac, part du programme que tu retiens bien</p>
        <p className="font-display text-6xl font-bold leading-none tabular-nums text-brand" aria-live="polite">{pct}&nbsp;%</p>
      </div>
      <div className="mt-4 h-4 overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full transition-[width] duration-500 ${pct >= 80 ? "bg-brand" : pct >= 50 ? "bg-gold" : "bg-ink-fade"}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-4 text-sm text-ink-2">Exemple : {sample.length} chapitres (maths, philo, physique, SVT), bac dans 150 jours, un tiers des chapitres jamais vus. Dans l'appli, le calcul se fait sur ton programme à toi.</p>
    </div>
  )
}

/** La courbe de l'oubli, avec et sans rappels */
export function ForgettingCurve() {
  const W = 560, H = 240, P = 28
  const x = (d: number) => P + (d / 30) * (W - 2 * P)
  const y = (r: number) => P + (1 - r) * (H - 2 * P)
  const once = Array.from({ length: 61 }, (_, i) => i / 2).map(d => `${x(d)},${y(Math.exp(-d / 2.5))}`).join(" ")
  // Avec rappels aux jours 2, 6, 14 : la courbe repart et s'aplatit à chaque fois
  const pts: string[] = []
  let s = 2.5, last = 0
  for (let i = 0; i <= 60; i++) {
    const d = i / 2
    if ([2, 6, 14].includes(d)) { pts.push(`${x(d)},${y(Math.exp(-(d - last) / s))}`); s = s * 2.6; last = d }
    pts.push(`${x(d)},${y(Math.exp(-(d - last) / s))}`)
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Sans révision, le souvenir d'un chapitre chute en quelques jours. Avec des rappels espacés, il reste haut.">
      {[0.25, 0.5, 0.75, 1].map(r => <line key={r} x1={P} x2={W - P} y1={y(r)} y2={y(r)} stroke="var(--line)" strokeWidth="1.5" />)}
      <polyline points={once} fill="none" stroke="var(--ink-fade)" strokeWidth="4" strokeDasharray="1 7" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={pts.join(" ")} fill="none" stroke="var(--brand)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      {[2, 6, 14].map(d => <circle key={d} cx={x(d)} cy={y(1)} r="6" fill="var(--brand)" />)}
      <text x={P} y={H - 6} fontSize="13" fontWeight="700" fill="var(--ink-2)">Jour 1</text>
      <text x={W - P} y={H - 6} fontSize="13" fontWeight="700" fill="var(--ink-2)" textAnchor="end">Jour 30</text>
    </svg>
  )
}
