"use client"

// Les moments animés de la page d'accueil. Tout tourne sur le vrai moteur (lib/memoire.ts) :
// aucune donnée inventée, aucune IA. Le temps des démos est accéléré.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import {
  AnimatePresence, motion, useInView, useMotionValueEvent, useScroll, useTransform, type MotionValue,
} from "framer-motion"
import { ArrowRight, Moon, Pause, Play, Sun, Users } from "lucide-react"
import {
  type Chapter, BLOCK, isSealed, memoryAvg, nextStability, planToday, projection, retention, PROGRAMMES, START,
} from "@/lib/memoire"
import { ChapterSeal } from "@/components/sceau"
import { LogoMark } from "@/components/logo"

const DAY = 86_400_000
const T0 = Date.UTC(2027, 0, 11, 18)
const iso = (t: number) => new Date(t).toISOString()
const ago = (d: number) => iso(T0 - d * DAY)
const EASE = [0.22, 1, 0.36, 1] as const

/** Mouvement réduit : préférence du système ou mode calme de StudySeal */
function useReducedMotion() {
  const [r, setR] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const read = () => setR(mq.matches || document.documentElement.dataset.calm === "1")
    read(); mq.addEventListener("change", read)
    return () => mq.removeEventListener("change", read)
  }, [])
  return r
}

// ── Héros : le mot « oublies » qui se ré-encre ──────────────────────────────
export function ReinkWord({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion()
  return (
    <span className="relative inline-block">
      <motion.span className="land-grad-text relative z-10 inline-block"
        initial={reduce ? false : { opacity: 0.18, filter: "blur(6px)" }}
        animate={{ opacity: 1, filter: "blur(0px)" }}
        transition={{ duration: 1.3, delay: 0.55, ease: EASE }}>
        {children}
      </motion.span>
      {/* Coup de pinceau sous le mot */}
      <svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className="absolute -bottom-[0.12em] left-[-2%] h-[0.28em] w-[104%]">
        <defs><linearGradient id="land-brush" x1="0" x2="1"><stop offset="0" stopColor="#ffe45c" /><stop offset="1" stopColor="#ff9a1a" /></linearGradient></defs>
        <motion.path d="M6 26 C 90 10, 170 30, 250 18 S 360 12, 394 20" fill="none" stroke="url(#land-brush)" strokeWidth="9" strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.9 }}
          transition={{ duration: 0.9, delay: 1.25, ease: EASE }} />
      </svg>
    </span>
  )
}

// ── Héros : la fenêtre de l'appli, en direct ─────────────────────────────────
const HERO_SEED: Chapter[] = [
  { id: "h1", subject: "Philo", name: "La liberté", stability: 3, last_reviewed: ago(5), reviews: 1 },
  { id: "h2", subject: "Maths", name: "Fonction logarithme", stability: 4, last_reviewed: ago(4), reviews: 2 },
  { id: "h3", subject: "SVT", name: "Glycémie et diabète", stability: 16, last_reviewed: ago(9), reviews: 3 },
  { id: "h4", subject: "Histoire", name: "La guerre froide", stability: 18, last_reviewed: ago(11), reviews: 3 },
  { id: "h5", subject: "SES", name: "Mobilité sociale", stability: 2, last_reviewed: ago(3), reviews: 1 },
  { id: "h6", subject: "Physique", name: "Circuit RC", stability: 14, last_reviewed: ago(8), reviews: 2 },
  { id: "h7", subject: "Philo", name: "La conscience", stability: 40, last_reviewed: ago(2), reviews: 4 },
  { id: "h8", subject: "Maths", name: "Suites", stability: 36, last_reviewed: ago(1), reviews: 4 },
  { id: "h9", subject: "SVT", name: "Brassage génétique", stability: 45, last_reviewed: ago(3), reviews: 5 },
  { id: "h10", subject: "Anglais", name: "Art and Power", stability: 6, last_reviewed: ago(2), reviews: 2 },
  { id: "h11", subject: "Physique", name: "Lois de Newton", stability: 9, last_reviewed: ago(4), reviews: 2 },
  { id: "h12", subject: "SES", name: "Croissance économique", stability: 1, last_reviewed: null, reviews: 0 },
]
const HERO_EXAM = 142

function inkTone(r: number, nouveau: boolean) {
  if (nouveau) return "var(--hair)"
  return r >= 0.8 ? "var(--moss)" : r >= 0.5 ? "#e7b25a" : "rgba(247,239,227,.32)"
}

/** `compact` : une seule colonne et une carte de mémoire resserrée (panneau des pages de compte). */
export function HeroDemo({ compact = false }: { compact?: boolean } = {}) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: "-10% 0px" })
  const [chs, setChs] = useState(HERO_SEED)
  const [day, setDay] = useState(0)
  const [stamp, setStamp] = useState<{ id: string; sealed: boolean } | null>(null)
  const [paused, setPaused] = useState(false)
  const running = inView && !reduce && !paused

  const now = T0 + day * DAY
  const examDate = new Date(T0 + HERO_EXAM * DAY).toISOString().slice(0, 10)
  const plan = planToday(chs, 4 * BLOCK, examDate, now)
  const avg = memoryAvg(chs, now)
  const sealed = chs.filter(c => isSealed(c, now))

  // Un « jour » passe toutes les 1,4 s ; un jour sur deux, le premier chapitre du plan est revu.
  const stateRef = useRef({ chs, day })
  stateRef.current = { chs, day }
  useEffect(() => {
    if (!running) return
    let tick = 0
    const id = setInterval(() => {
      tick++
      const { chs: cur, day: d } = stateRef.current
      if (d >= 60) { setChs(HERO_SEED); setDay(0); return }
      const t = T0 + d * DAY
      if (tick % 2 === 0) {
        const top = planToday(cur, 4 * BLOCK, examDate, t)[0]
        if (top) {
          const s = nextStability(top, "facile", t)
          const after = { ...top, stability: s, last_reviewed: iso(t) }
          setStamp({ id: top.id, sealed: isSealed(after, t) })
          setTimeout(() => {
            setChs(cs => cs.map(c => c.id === top.id ? { ...after, reviews: c.reviews + 1 } : c))
            setStamp(null)
          }, 950)
        }
      } else setDay(x => x + 1)
    }, 1400)
    return () => clearInterval(id)
  }, [running, examDate])

  return (
    <div ref={ref} className={`relative mx-auto w-full ${compact ? "max-w-xl" : "max-w-5xl"}`}>
      {/* Halo vermillon derrière la fenêtre */}
      <div aria-hidden className="absolute -inset-x-10 -top-10 bottom-10 -z-10 rounded-[48px] bg-[radial-gradient(60%_60%_at_50%_40%,rgba(0,0,0,.35),transparent_70%)] blur-2xl" />
      <div className="overflow-hidden rounded-[22px] border border-[var(--hair)] bg-[var(--night-2)] shadow-[0_40px_120px_-40px_rgba(0,0,0,.8)] sm:rounded-[28px]">
        {/* Barre de l'appli */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--hair)] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <LogoMark size={26} />
            <span className="ld text-[15px] font-semibold text-[var(--cream)]">Aujourd&apos;hui</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[var(--night-3)] px-3 py-1 text-[13px] font-semibold tabular-nums text-[var(--cream)]">Bac J-{Math.max(0, HERO_EXAM - day)}</span>
            <button type="button" onClick={() => setPaused(p => !p)} disabled={!!reduce}
              aria-label={running ? "Mettre la démo en pause" : "Lancer la démo"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--cream-2)] transition-colors hover:bg-[var(--night-3)] hover:text-[var(--cream)] disabled:opacity-40">
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className={compact ? "grid" : "grid md:grid-cols-[1.25fr_1fr]"}>
          {/* Le plan du soir */}
          <div className={compact ? "border-b border-[var(--hair)] p-4 sm:p-5" : "border-b border-[var(--hair)] p-4 sm:p-6 md:border-b-0 md:border-r"}>
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--cream-3)]">Ce soir · {plan.length * BLOCK} min</p>
            <p className="ld mt-1 text-2xl font-semibold text-[var(--cream)] sm:text-[28px]">{plan.length} chapitres à raviver</p>
            <ul className="mt-4 space-y-2" aria-live="off">
              <AnimatePresence initial={false}>
                {plan.map((c, i) => {
                  const r = retention(c, now), isNew = !c.last_reviewed
                  const st = stamp?.id === c.id ? stamp : null
                  return (
                    <motion.li key={c.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0, borderWidth: 0, transition: { duration: 0.3 } }} transition={{ duration: 0.45, ease: EASE }}
                      className={`relative flex items-center gap-3 overflow-hidden rounded-2xl border px-3 py-3 sm:px-4 ${i === 0 ? "border-[var(--cream-3)] bg-[var(--night-3)]" : "border-[var(--hair)]"}`}>
                      <ChapterSeal name={c.name} sealed={false} size={36} className="!border-[var(--cream-3)] !text-[var(--cream-2)]" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-medium text-[var(--cream-3)]">{c.subject} · 25 min</p>
                        <p className="truncate text-[15px] font-semibold text-[var(--cream)]">{c.name}</p>
                        <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[var(--hair)]">
                          <span className="block h-full rounded-full transition-[width,background-color] duration-700" style={{ width: `${isNew ? 0 : Math.max(4, r * 100)}%`, background: inkTone(r, isNew) }} />
                        </span>
                      </div>
                      <span className="w-12 text-right text-[13px] font-semibold tabular-nums text-[var(--cream-2)]">{isNew ? "nouv." : `${Math.round(r * 100)} %`}</span>
                      <AnimatePresence>
                        {st && (
                          <motion.span key="stamp" initial={{ scale: 2.2, opacity: 0, rotate: -18 }} animate={{ scale: 1, opacity: 1, rotate: -8 }}
                            exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 480, damping: 17 }}
                            className="absolute right-3 top-1/2 -mt-5 flex h-10 items-center rounded-lg border-2 border-[var(--seal-hi)] bg-[var(--night-2)]/90 px-3 text-[13px] font-bold uppercase tracking-[0.08em] text-[var(--seal-hi)]">
                            {st.sealed ? "Scellé" : "Revu"}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          </div>

          {/* La mémoire du programme */}
          {compact ? (
            <div className="flex items-center gap-4 p-4 sm:p-5">
              <DarkRing pct={avg} size={84} label="mémoire" />
              <div className="min-w-0 flex-1">
                <div className="grid grid-cols-12 gap-1" aria-hidden>
                  {chs.map(c => {
                    const r = retention(c, now)
                    return (
                      <span key={c.id} className="flex h-10 items-end overflow-hidden rounded bg-[var(--hair)]">
                        <span className="block w-full rounded transition-[height,background-color] duration-700" style={{ height: `${c.last_reviewed ? Math.max(6, r * 100) : 0}%`, background: inkTone(r, !c.last_reviewed) }} />
                      </span>
                    )
                  })}
                </div>
                <p className="mt-2 text-[13px] text-[var(--cream-2)]"><b className="tabular-nums text-[var(--cream)]">{sealed.length}</b> / {chs.length} chapitres scellés · l&apos;encre pâlit quand tu oublies</p>
              </div>
            </div>
          ) : (
          <div className="p-4 sm:p-6">
            <div className="flex items-center gap-5">
              <DarkRing pct={avg} size={108} label="mémoire" />
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--cream-3)]">Ton programme</p>
                <p className="mt-1 text-[15px] leading-snug text-[var(--cream-2)]">Chaque barre est un chapitre. L&apos;encre pâlit quand tu oublies.</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-6 gap-1.5" aria-hidden>
              {chs.map(c => {
                const r = retention(c, now)
                return (
                  <span key={c.id} className="flex h-14 items-end overflow-hidden rounded-md bg-[var(--hair)]">
                    <span className="block w-full rounded-md transition-[height,background-color] duration-700" style={{ height: `${c.last_reviewed ? Math.max(6, r * 100) : 0}%`, background: inkTone(r, !c.last_reviewed) }} />
                  </span>
                )
              })}
            </div>
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[var(--hair)] px-4 py-3">
              <p className="text-[14px] text-[var(--cream-2)]"><b className="ld text-xl font-semibold tabular-nums text-[var(--cream)]">{sealed.length}</b> / {chs.length} chapitres scellés</p>
              <div className="flex -space-x-2">
                {sealed.slice(0, 4).map(c => <ChapterSeal key={c.id} name={c.name} sealed size={28} />)}
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
      <p className="mt-3 text-center text-[13px] text-[var(--cream-3)]">Démo en accéléré, calculée par le vrai moteur de StudySeal.</p>
    </div>
  )
}

export function DarkRing({ pct, size = 120, label }: { pct: number; size?: number; label: string }) {
  const r = 44, c = 2 * Math.PI * r
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${pct} % ${label}`}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--hair)" strokeWidth="7" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={pct >= 70 ? "var(--moss)" : pct >= 45 ? "#e7b25a" : "var(--seal-hi)"} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} style={{ transition: "stroke-dashoffset .8s cubic-bezier(.22,1,.36,1), stroke .6s" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="ld font-semibold leading-none tabular-nums text-[var(--cream)]" style={{ fontSize: size * 0.27 }}>{pct}<span style={{ fontSize: size * 0.13 }}> %</span></span>
        <span className="mt-1 text-[11px] font-medium text-[var(--cream-3)]">{label}</span>
      </div>
    </div>
  )
}

// ── Bandeau des matières qui défile ─────────────────────────────────────────
export function SubjectMarquee() {
  const [paused, setPaused] = useState(false)
  const items = useMemo(() => PROGRAMMES.filter(p => p.subject !== "Grand oral")
    .flatMap(p => p.chapters.slice(0, 4).map(n => `${p.subject} · ${n}`)), [])
  return (
    <div className="relative border-y border-[var(--hair)] py-5">
      <p className="sr-only">Les programmes de Terminale sont prêts : philosophie, maths, physique-chimie, SVT, SES, HGGSP.</p>
      <div aria-hidden className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
        <div className="land-marquee flex w-max gap-8 pr-8" data-paused={paused ? "1" : "0"}>
          {[...items, ...items].map((t, i) => (
            <span key={i} className="flex items-center gap-8 whitespace-nowrap text-[15px] font-medium text-[var(--cream-2)]">
              {t}<span className="h-1.5 w-1.5 rotate-45 bg-[var(--pop)]" />
            </span>
          ))}
        </div>
      </div>
      <button type="button" onClick={() => setPaused(p => !p)} aria-label={paused ? "Relancer le défilement" : "Arrêter le défilement"}
        className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--red-deep)] text-[#fff]">
        {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
      </button>
    </div>
  )
}

// ── Manifeste : les mots se ré-encrent au fil du défilement ─────────────────
function Word({ w, i, n, p, hot }: { w: string; i: number; n: number; p: MotionValue<number>; hot: boolean }) {
  const a = (i / n) * 0.78
  const opacity = useTransform(p, [a, a + 0.08], [0.16, 1])
  return <motion.span style={{ opacity }}><span className={hot ? "land-mark" : undefined}>{w}</span> </motion.span>
}

export function InkManifesto({ text, hot }: { text: string; hot: string[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.75", "end 0.6"] })
  const words = text.split(" ")
  const hotSet = new Set(hot)
  return (
    <div ref={ref} className="relative">
      <p className="ld text-[clamp(1.9rem,4.6vw,4rem)] font-semibold leading-[1.08] text-ink">
        {reduce
          ? words.map((w, i) => <span key={i}><span className={hotSet.has(w) ? "land-mark" : undefined}>{w}</span> </span>)
          : words.map((w, i) => <Word key={i} w={w} i={i} n={words.length} p={scrollYProgress} hot={hotSet.has(w)} />)}
      </p>
    </div>
  )
}

// ── La courbe de l'oubli, tracée à l'écran ──────────────────────────────────
export function CurveDraw() {
  const ref = useRef<SVGSVGElement>(null)
  const inView = useInView(ref, { once: true, margin: "-20% 0px" })
  const reduce = useReducedMotion()
  const go = inView || !!reduce
  const W = 640, H = 340, P = 36
  const x = (d: number) => P + (d / 30) * (W - 2 * P)
  const y = (r: number) => P + (1 - r) * (H - 2 * P - 20)
  const once = Array.from({ length: 121 }, (_, i) => i / 4).map((d, i) => `${i ? "L" : "M"}${x(d).toFixed(1)},${y(Math.exp(-d / 2.5)).toFixed(1)}`).join(" ")
  const reviews = [2, 6, 14]
  const segs: string[] = []
  let s = 2.5, last = 0
  for (let i = 0; i <= 120; i++) {
    const d = i / 4
    if (reviews.includes(d)) { segs.push(`L${x(d).toFixed(1)},${y(Math.exp(-(d - last) / s)).toFixed(1)}`); s *= 2.6; last = d }
    segs.push(`${i ? "L" : "M"}${x(d).toFixed(1)},${y(Math.exp(-(d - last) / s)).toFixed(1)}`)
  }
  const draw = (delay: number, dur = 1.8) => ({
    initial: reduce ? false : { pathLength: 0 }, animate: go ? { pathLength: 1 } : undefined,
    transition: { duration: dur, delay, ease: EASE },
  })
  const fadeIn = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 6 }, animate: go ? { opacity: 1, y: 0 } : undefined, transition: { duration: 0.5, delay },
  })
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img"
      aria-label="Sans révision, le souvenir d'un chapitre chute en quelques jours. Avec trois rappels bien placés, il reste au-dessus de 80 % pendant un mois.">
      {[0.25, 0.5, 0.75, 1].map(r => (
        <g key={r}>
          <line x1={P} x2={W - P} y1={y(r)} y2={y(r)} stroke="var(--line)" strokeWidth="1" />
          <text x={P - 8} y={y(r) + 4} fontSize="12" fill="var(--ink-2)" textAnchor="end">{r * 100}</text>
        </g>
      ))}
      <motion.path d={once} fill="none" stroke="var(--ink-fade)" strokeWidth="3.5" strokeDasharray="2 8" strokeLinecap="round" {...draw(0.1, 1.4)} />
      <motion.path d={segs.join(" ")} fill="none" stroke="var(--brand)" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" {...draw(0.6, 2.2)} />
      {reviews.map((d, i) => (
        <motion.g key={d} {...fadeIn(1 + i * 0.45)}>
          <circle cx={x(d)} cy={y(1)} r="9" fill="var(--seal)" />
          <circle cx={x(d)} cy={y(1)} r="15" fill="none" stroke="var(--seal)" strokeOpacity=".35" strokeWidth="2" />
        </motion.g>
      ))}
      {/* Annotations « stylo rouge » */}
      <motion.g {...fadeIn(2.2)}>
        <text x={x(2) + 14} y={y(1) - 18} className="lh" fontSize="24" fontWeight="700" fill="var(--seal)">les rappels de StudySeal</text>
      </motion.g>
      <motion.g {...fadeIn(1.4)}>
        <text x={x(8)} y={y(0.06) - 12} className="lh" fontSize="24" fontWeight="700" fill="var(--ink-2)">révisé une seule fois…</text>
      </motion.g>
      <text x={P} y={H - 6} fontSize="13" fontWeight="600" fill="var(--ink-2)">Jour 1</text>
      <text x={W - P} y={H - 6} fontSize="13" fontWeight="600" fill="var(--ink-2)" textAnchor="end">Jour 30</text>
    </svg>
  )
}

// ── Les étapes, en cartes qui s'empilent ────────────────────────────────────
export type Step = { n: string; title: string; text: string; points: string[]; note: string; demo: ReactNode; tone: "paper" | "white" | "night" }

function StackCard({ s, i, total, progress }: { s: Step; i: number; total: number; progress: MotionValue<number> }) {
  const scale = useTransform(progress, [i / total, 1], [1, 1 - (total - 1 - i) * 0.035])
  const night = s.tone === "night"
  return (
    <div className="lg:sticky lg:h-[min(88vh,640px)]" style={{ top: `calc(5.5rem + ${i * 18}px)` }}>
      <motion.article style={{ scale }} className={`grid h-full origin-top gap-8 overflow-hidden rounded-[32px] border p-6 sm:p-10 lg:grid-cols-[1fr_minmax(0,400px)] lg:items-center lg:gap-14 lg:p-14 ${night ? "land-night border-[var(--hair)]" : s.tone === "white" ? "border-line bg-surface" : "border-line bg-surface-2"}`}>
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <span className="ld land-stamp-grad flex h-12 w-12 -rotate-6 items-center justify-center rounded-[22%] text-lg font-semibold text-[#fff8ee]">{s.n}</span>
            <span className={`text-sm font-medium ${night ? "text-[var(--cream-3)]" : "text-ink-2"}`}>Étape {s.n} sur {total}</span>
          </div>
          <h3 className={`ld mt-6 text-[clamp(2rem,4vw,3.4rem)] font-semibold leading-[1.02] ${night ? "text-[var(--cream)]" : "text-ink"}`}>{s.title}</h3>
          <p className={`mt-4 max-w-md text-lg leading-relaxed ${night ? "text-[var(--cream-2)]" : "text-ink-2"}`}>{s.text}</p>
          <ul className="mt-6 space-y-2.5">
            {s.points.map(p => (
              <li key={p} className={`flex items-start gap-3 text-[15px] ${night ? "text-[var(--cream)]" : "text-ink"}`}>
                <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rotate-45 bg-[var(--seal)]" />{p}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative min-w-0">
          <p aria-hidden className={`lh absolute -top-9 right-2 rotate-[-4deg] text-[26px] font-bold ${night ? "text-[var(--seal-hi)]" : "text-[var(--seal)]"}`}>{s.note}</p>
          <div className="rounded-[28px] border border-line bg-[var(--paper)] p-4 text-ink shadow-[0_30px_60px_-30px_rgba(43,33,24,.45)] sm:p-5">
            {s.demo}
          </div>
        </div>
      </motion.article>
    </div>
  )
}

export function StackedSteps({ steps }: { steps: Step[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] })
  return (
    <div ref={ref} className="grid gap-6 lg:gap-[18vh]">
      {steps.map((s, i) => <StackCard key={s.n} s={s} i={i} total={steps.length} progress={scrollYProgress} />)}
    </div>
  )
}

// ── Le jour J : curseur de minutes, sur la nuit ─────────────────────────────
export function DayJPanel() {
  const [min, setMin] = useState(40)
  const sample = useMemo<Chapter[]>(() => PROGRAMMES.slice(0, 4).flatMap(p => p.chapters.map((n, i) => {
    const s = START[i % 3 === 0 ? "maitrise" : i % 3 === 1 ? "moyen" : "pasvu"]
    return { id: p.subject + n, subject: p.subject, name: n, stability: s.stability, last_reviewed: s.daysAgo == null ? null : ago(s.daysAgo), reviews: 0 }
  })), [])
  const examDate = new Date(T0 + 150 * DAY).toISOString().slice(0, 10)
  const proj = useMemo(() => projection(sample, min, examDate, T0), [sample, min, examDate])
  const pct = proj?.readyPct ?? 0
  return (
    <div className="rounded-[32px] border border-[var(--hair)] bg-[var(--night-2)] p-6 sm:p-9">
      <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-center">
        <DarkRing pct={pct} size={190} label="prêt le jour J" />
        <div className="w-full min-w-0 flex-1">
          <label htmlFor="land-minutes" className="block text-[15px] font-medium text-[var(--cream-2)]">Tu révises chaque jour</label>
          <p className="ld mt-1 text-5xl font-semibold tabular-nums text-[var(--cream)]" aria-hidden>{min}<span className="text-2xl text-[var(--cream-2)]"> min</span></p>
          <input id="land-minutes" type="range" min={20} max={90} step={5} value={min} onChange={e => setMin(+e.target.value)}
            aria-valuetext={`${min} minutes par jour, ${pct} % prêt le jour J`}
            className="mt-4 h-11 w-full cursor-pointer accent-[var(--seal-hi)]" />
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--cream-2)]" aria-live="polite">
            Le jour du bac, tu retiens bien <b className="text-[var(--cream)]">{pct} %</b> du programme.
          </p>
        </div>
      </div>
      <p className="mt-7 border-t border-[var(--hair)] pt-5 text-[13px] leading-relaxed text-[var(--cream-3)]">
        {`Exemple : ${sample.length} chapitres de maths, philo, physique et SVT, bac dans 150 jours, un tiers jamais vus. Dans l'appli, le calcul se fait sur ton programme.`}
      </p>
    </div>
  )
}

// ── Le mur des sceaux : ils tombent un à un ─────────────────────────────────
const WALL = ["La conscience", "La liberté", "Le travail", "La vérité", "Suites", "Dérivation et convexité", "Fonction logarithme", "Calcul intégral",
  "Brassage génétique", "Glycémie et diabète", "Climats passés et futurs", "Circuit RC", "Deuxième loi de Newton", "Cinétique chimique",
  "Mobilité sociale", "Croissance économique", "Les océans", "Le patrimoine"]
const ORDER = [4, 0, 8, 12, 1, 15, 6, 10, 2, 16, 13]

export function SealWall() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: "-25% 0px" })
  const reduce = useReducedMotion()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!inView) return
    if (reduce) { setN(ORDER.length); return }
    let k = 0
    const id = setInterval(() => { k++; setN(k); if (k >= ORDER.length) clearInterval(id) }, 260)
    return () => clearInterval(id)
  }, [inView, reduce])
  const on = new Set(ORDER.slice(0, n))
  return (
    <div ref={ref}>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6" aria-label={`${ORDER.length} chapitres scellés sur ${WALL.length}`}>
        {WALL.map((name, i) => (
          <li key={name} className="flex flex-col items-center gap-2 text-center">
            <ChapterSeal name={name} sealed={on.has(i)} stamp size={58} />
            <span className="line-clamp-2 text-[12px] font-medium leading-tight text-ink-2">{name}</span>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-center text-ink-2"><b className="ld text-3xl font-semibold tabular-nums text-ink">{n}</b> / {WALL.length} chapitres scellés</p>
    </div>
  )
}

// ── Petits visuels vivants des tuiles ───────────────────────────────────────
export function TimerTile() {
  const reduce = useReducedMotion()
  const [t, setT] = useState(25 * 60)
  useEffect(() => {
    if (reduce) return
    const id = setInterval(() => setT(x => (x <= 0 ? 25 * 60 : x - 7)), 100)
    return () => clearInterval(id)
  }, [reduce])
  const mm = String(Math.floor(t / 60)).padStart(2, "0"), ss = String(t % 60).padStart(2, "0")
  const c = 2 * Math.PI * 44
  return (
    <div className="flex items-center gap-6">
      <div className="relative h-32 w-32 flex-shrink-0" aria-hidden>
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r="44" fill="none" stroke="var(--line)" strokeWidth="6" />
          <circle cx="50" cy="50" r="44" fill="none" stroke="var(--seal)" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - t / 1500)} />
        </svg>
        <span className="ld absolute inset-0 flex items-center justify-center text-2xl font-semibold tabular-nums text-ink">{mm}:{ss}</span>
      </div>
      <div className="min-w-0 text-[15px] text-ink-2">
        <p className="font-medium text-ink">Philo · La liberté</p>
        <p className="mt-1">Lancé depuis ton plan. À la fin, tu notes : dur, moyen ou facile.</p>
      </div>
    </div>
  )
}

export function RoomTile() {
  const people = ["M", "S", "Y", "L"]
  return (
    <div className="flex flex-col gap-3">
      <div className="flex -space-x-3" aria-hidden>
        {people.map((p, i) => (
          <motion.span key={p} initial={{ y: 0 }} animate={{ y: [0, -4, 0] }} transition={{ duration: 3, delay: i * 0.4, repeat: Infinity, ease: "easeInOut" }}
            className="ld flex h-12 w-12 items-center justify-center rounded-full border-2 border-surface bg-surface-2 text-lg font-semibold text-ink">{p}</motion.span>
        ))}
      </div>
      <p className="flex items-center gap-2 text-[15px] text-ink-2"><Users className="h-4 w-4 flex-shrink-0" aria-hidden /> Un code, le même minuteur pour tous</p>
    </div>
  )
}

export function NightTile() {
  const reduce = useReducedMotion()
  const [night, setNight] = useState(false)
  useEffect(() => {
    if (reduce) return
    const id = setInterval(() => setNight(x => !x), 2800)
    return () => clearInterval(id)
  }, [reduce])
  return (
    <div aria-hidden className={`flex h-20 items-center justify-between rounded-2xl px-5 transition-colors duration-700 ${night ? "bg-[#1c1611] text-[#fbefe0]" : "bg-[#fff8ee] text-[#2b2118]"}`}>
      <span className="ld text-lg font-semibold">{night ? "Mode soir" : "Mode jour"}</span>
      <span className={`relative flex h-8 w-14 items-center rounded-full px-1 transition-colors duration-700 ${night ? "bg-[#ef6a4b]" : "bg-[#e9dcc8]"}`}>
        <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 30 }} className={`flex h-6 w-6 items-center justify-center rounded-full bg-[#fff] text-[#2b2118] ${night ? "ml-auto" : ""}`}>
          {night ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
        </motion.span>
      </span>
    </div>
  )
}

export function SealTile() {
  return (
    <div className="flex items-center gap-3" aria-hidden>
      {["Suites", "La conscience", "Circuit RC"].map((n, i) => (
        <motion.span key={n} initial={{ rotate: 0 }} animate={{ rotate: [0, -4, 0] }} transition={{ duration: 3.2, delay: i * 0.5, repeat: Infinity }}>
          <ChapterSeal name={n} sealed size={52} />
        </motion.span>
      ))}
      <ChapterSeal name="Glycémie" sealed={false} size={52} />
    </div>
  )
}

export function GardenTile() {
  const reduce = useReducedMotion()
  const [coins, setCoins] = useState(35)
  const [pop, setPop] = useState(0)
  useEffect(() => {
    if (reduce) return
    const id = setInterval(() => { setCoins(c => (c >= 80 ? 35 : c + 5)); setPop(p => p + 1) }, 3000)
    return () => clearInterval(id)
  }, [reduce])
  return (
    <div className="flex items-center gap-4" aria-hidden>
      <svg viewBox="0 0 64 64" className="h-16 w-16 flex-shrink-0">
        <ellipse cx="32" cy="56" rx="22" ry="4" fill="var(--line)" />
        <rect x="29" y="34" width="6" height="22" rx="2" fill="#7a5638" />
        <circle cx="32" cy="26" r="16" fill="var(--leaf)" />
        <circle cx="22" cy="32" r="9" fill="var(--brand)" />
        <circle cx="43" cy="31" r="10" fill="var(--brand)" />
        <circle cx="26" cy="20" r="3" fill="#ffd1c2" /><circle cx="39" cy="18" r="2.5" fill="#ffd1c2" /><circle cx="36" cy="30" r="2.5" fill="#ffd1c2" />
      </svg>
      <div className="relative">
        <p className="ld text-3xl font-semibold tabular-nums text-ink">{coins}<span className="text-base font-medium text-ink-2"> pièces</span></p>
        <AnimatePresence>
          {pop > 0 && <motion.span key={pop} initial={{ opacity: 0, y: 4 }} animate={{ opacity: [0, 1, 0], y: -18 }} transition={{ duration: 1.4 }}
            className="absolute -top-2 right-0 text-sm font-semibold text-ink">+5</motion.span>}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ── Barre d'action collante ─────────────────────────────────────────────────
export function StickyCta() {
  const { scrollY } = useScroll()
  const [show, setShow] = useState(false)
  useMotionValueEvent(scrollY, "change", y => {
    const end = document.getElementById("fin")
    const endTop = end ? end.getBoundingClientRect().top : Infinity
    setShow(y > window.innerHeight * 0.9 && endTop > window.innerHeight * 0.85)
  })
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}
          className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] md:hidden">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full border border-[var(--hair)] bg-[var(--night)]/95 py-2 pl-3 pr-2 text-[var(--cream)] shadow-[0_20px_50px_-20px_rgba(0,0,0,.7)] backdrop-blur sm:pl-4">
            <span className="flex min-w-0 items-center gap-2.5">
              <LogoMark size={30} />
              <span className="min-w-0 text-[14px] leading-tight"><b className="block font-semibold">7 jours gratuits</b><span className="text-[var(--cream-2)]">puis 5 € une fois</span></span>
            </span>
            <Link href="/signup" className="land-btn land-btn-seal !min-h-11 flex-shrink-0 !px-5 !text-[15px]">Commencer <ArrowRight className="land-arrow h-4 w-4" /></Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ── Entrée douce d'un bloc quand il arrive à l'écran (titres uniquement) ────
export function Rise({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-12% 0px" }} transition={{ duration: 0.8, delay, ease: EASE }}>
      {children}
    </motion.div>
  )
}
