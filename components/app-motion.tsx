"use client"

// Les pièces animées communes à tous les onglets de l'appli, dans le style de la page d'accueil :
//   · PageHero : le grand bandeau de titre (dégradé vermillon ou encre noire), entrée en cascade,
//   · CountUp : un chiffre qui défile jusqu'à sa valeur,
//   · Stagger / Rise : faire monter les blocs d'une page l'un après l'autre,
//   · SectionTitle : petit surtitre + titre de section.

import { useEffect, useRef, useState, type ReactNode } from "react"
import { animate, motion, useInView, useReducedMotion, type Variants } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import { LOGO } from "@/lib/brand-svg"
import { cn } from "@/lib/utils"

const EASE = [0.22, 1, 0.36, 1] as const

/** Un nombre qui défile jusqu'à sa valeur la première fois qu'il apparaît */
export function CountUp({ value, decimals = 0, duration = 1.1, className, format }:
  { value: number; decimals?: number; duration?: number; className?: string; format?: (n: number) => string }) {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: "-40px" })
  const [shown, setShown] = useState(reduce ? value : 0)
  const fmt = format ?? ((n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }))
  useEffect(() => {
    if (reduce) { setShown(value); return }
    if (!inView) return
    const c = animate(0, value, { duration, ease: EASE, onUpdate: v => setShown(v) })
    return () => c.stop()
  }, [value, inView, reduce, duration])
  return <span ref={ref} className={cn("tabular-nums", className)}>{fmt(decimals ? shown : Math.round(shown))}</span>
}

const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } } }
const item: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } }

/** Fait monter ses enfants <Rise> l'un après l'autre */
export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return <motion.div variants={container} initial="hidden" animate="show" className={className}>{children}</motion.div>
}
export function Rise({ children, className }: { children: ReactNode; className?: string }) {
  return <motion.div variants={item} className={className}>{children}</motion.div>
}

/** Mot mis en valeur dans un titre de héros (dégradé jaune → or) */
export function Em({ children }: { children: ReactNode }) {
  return <span className="ss-grad-text">{children}</span>
}

export type HeroStat = { value: number; label: string; suffix?: string; prefix?: string; decimals?: number; text?: string }

/**
 * Le bandeau en tête de chaque onglet.
 * tone="red" : le dégradé vermillon de l'accueil · tone="dark" : encre noire avec une lueur vermillon.
 * compact : version courte pour les onglets où l'on travaille (tâches, planning…), pour que le travail
 * soit visible dès le premier écran.
 */
export function PageHero({ kicker, title, sub, icon: Icon, stats, actions, tone = "dark", children, className, compact = false }: {
  kicker?: string; title: ReactNode; sub?: ReactNode; icon?: LucideIcon
  stats?: HeroStat[]; actions?: ReactNode; tone?: "red" | "dark"; children?: ReactNode; className?: string; compact?: boolean
}) {
  const reduce = useReducedMotion()
  if (compact) return <CompactHero {...{ kicker, title, sub, Icon, stats, actions, tone, className, reduce: !!reduce }} />
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, ease: EASE }}
      className={cn("relative isolate overflow-hidden rounded-[2rem] p-6 sm:p-9",
        tone === "red" ? "ss-on-red ss-red-bg shadow-[0_30px_70px_-40px_rgba(212,47,11,.8)]" : "ss-dark ss-dark-bg shadow-[0_30px_70px_-42px_rgba(0,0,0,.9)]",
        className)}>
      {/* Lueurs qui dérivent, grain et le S du logo en filigrane */}
      <HeroBackdrop tone={tone} />

      <motion.div variants={container} initial={reduce ? "show" : "hidden"} animate="show"
        className={cn("relative grid gap-6", children ? "lg:grid-cols-[1.25fr_1fr] lg:items-center" : "")}>
        <div className="min-w-0">
          {kicker && (
            <motion.p variants={item} className="ss-pill">
              {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden /> : <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#ffd400]" />}
              {kicker}
            </motion.p>
          )}
          <motion.h1 variants={item} className="mt-4 font-display text-[clamp(2rem,4.4vw,3.25rem)] font-bold leading-[1.02] tracking-[-0.04em] text-[#fff]">
            {title}
          </motion.h1>
          {sub && <motion.div variants={item} className="mt-3 max-w-xl text-[15px] leading-relaxed text-[rgba(255,255,255,.84)] sm:text-base">{sub}</motion.div>}
          {stats && stats.length > 0 && (
            <motion.dl variants={item} className={cn("mt-6 gap-x-8 gap-y-4", stats.length === 4 && children ? "grid w-fit grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4" : "flex flex-wrap")}>
              {stats.map(s => (
                <div key={s.label} className="min-w-0">
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="font-display text-3xl font-bold leading-none tracking-[-0.03em] text-[#fff] sm:text-4xl">
                    {s.text ?? <>{s.prefix}<CountUp value={s.value} decimals={s.decimals} />{s.suffix}</>}
                  </dd>
                  <p aria-hidden className="mt-1.5 text-[13px] font-medium text-[rgba(255,255,255,.72)]">{s.label}</p>
                </div>
              ))}
            </motion.dl>
          )}
          {actions && <motion.div variants={item} className="mt-6 flex flex-wrap items-center gap-3">{actions}</motion.div>}
        </div>
        {children && <motion.div variants={item} className="min-w-0">{children}</motion.div>}
      </motion.div>
    </motion.section>
  )
}

function HeroBackdrop({ tone, small }: { tone: "red" | "dark"; small?: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className={cn("land-blob-a absolute -left-24 -top-24 h-72 w-72 rounded-full blur-3xl", tone === "red" ? "bg-[#ffb02e]/40" : "bg-[#d42f0b]/35")} />
      <div className={cn("land-blob-b absolute -bottom-28 right-[-4rem] h-80 w-80 rounded-full blur-3xl", tone === "red" ? "bg-[#7a1403]/45" : "bg-[#ff6a3d]/18")} />
      <div className="land-grain absolute inset-0" />
      <svg viewBox="0 0 100 100" className={cn("absolute top-1/2 -translate-y-1/2 opacity-[.13]", small ? "-right-6 h-44 w-44" : "-right-10 h-[19rem] w-[19rem] sm:h-[24rem] sm:w-[24rem]")}>
        <path d={LOGO.top} fill="none" stroke="#fff" strokeWidth={LOGO.stroke} strokeLinecap="round" />
        <path d={LOGO.bottom} fill="none" stroke="#fff" strokeWidth={LOGO.stroke} strokeLinecap="round" />
      </svg>
    </div>
  )
}

/** Le bandeau court : titre à gauche, chiffres et boutons à droite, sur une hauteur réduite */
function CompactHero({ kicker, title, sub, Icon, stats, actions, tone, className, reduce }: {
  kicker?: string; title: ReactNode; sub?: ReactNode; Icon?: LucideIcon
  stats?: HeroStat[]; actions?: ReactNode; tone: "red" | "dark"; className?: string; reduce: boolean
}) {
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE }}
      className={cn("relative isolate overflow-hidden rounded-[1.5rem] px-5 py-5 sm:px-7 sm:py-6",
        tone === "red" ? "ss-on-red ss-red-bg shadow-[0_24px_60px_-40px_rgba(212,47,11,.8)]" : "ss-dark ss-dark-bg shadow-[0_24px_60px_-42px_rgba(0,0,0,.9)]",
        className)}>
      <HeroBackdrop tone={tone} small />
      <motion.div variants={container} initial={reduce ? "show" : "hidden"} animate="show"
        className="relative grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-8">
        <div className="min-w-0">
          {kicker && (
            <motion.p variants={item} className="ss-pill">
              {Icon ? <Icon className="h-3.5 w-3.5" aria-hidden /> : <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#ffd400]" />}
              {kicker}
            </motion.p>
          )}
          <motion.h1 variants={item} className="mt-3 font-display text-[clamp(1.55rem,2.6vw,2.15rem)] font-bold leading-[1.05] tracking-[-0.035em] text-[#fff]">
            {title}
          </motion.h1>
          {sub && <motion.div variants={item} className="mt-2 line-clamp-2 max-w-2xl text-sm leading-relaxed text-[rgba(255,255,255,.82)] sm:line-clamp-none">{sub}</motion.div>}
        </div>
        {(stats?.length || actions) ? (
          <motion.div variants={item} className="flex flex-col gap-4 lg:items-end">
            {stats && stats.length > 0 && (
              <dl className="flex flex-wrap gap-x-6 gap-y-3 lg:justify-end">
                {stats.map(s => (
                  <div key={s.label} className="min-w-0">
                    <dt className="sr-only">{s.label}</dt>
                    <dd className="font-display text-2xl font-bold leading-none tracking-[-0.03em] text-[#fff]">
                      {s.text ?? <>{s.prefix}<CountUp value={s.value} decimals={s.decimals} />{s.suffix}</>}
                    </dd>
                    <p aria-hidden className="mt-1 text-[12px] font-medium text-[rgba(255,255,255,.72)]">{s.label}</p>
                  </div>
                ))}
              </dl>
            )}
            {actions && <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">{actions}</div>}
          </motion.div>
        ) : null}
      </motion.div>
    </motion.section>
  )
}

/** Surtitre vermillon + titre de section */
export function SectionTitle({ kicker, title, action, id, className }: { kicker?: string; title: ReactNode; action?: ReactNode; id?: string; className?: string }) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-end justify-between gap-3", className)}>
      <div>
        {kicker && <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-seal">{kicker}</p>}
        <h2 id={id} className="mt-1 font-display text-2xl font-bold tracking-[-0.03em] text-ink sm:text-[1.75rem]">{title}</h2>
      </div>
      {action}
    </div>
  )
}

/** Anneau en dégradé jaune → vermillon qui se remplit, chiffre qui défile au centre (sur fond sombre) */
export function GlowRing({ pct, label, size = "md" }: { pct: number; label: string; size?: "md" | "sm" }) {
  const reduce = useReducedMotion()
  const id = "glow-" + Math.round(pct) + "-" + label.length
  const r = 43, c = 2 * Math.PI * r, target = c * (1 - Math.max(0, Math.min(100, pct)) / 100)
  return (
    <div className={cn("relative mx-auto", size === "md" ? "h-44 w-44 sm:h-48 sm:w-48" : "h-32 w-32")} role="img" aria-label={`${pct} % ${label}`}>
      <svg viewBox="0 0 100 100" aria-hidden className="ss-spin absolute inset-0 h-full w-full">
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth=".7" strokeDasharray="1.2 3.4" />
      </svg>
      <svg viewBox="0 0 100 100" aria-hidden className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe14d" /><stop offset=".5" stopColor="#ff9f1c" /><stop offset="1" stopColor="#ff4d1f" /></linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.09)" strokeWidth="7" />
        <motion.circle cx="50" cy="50" r={r} fill="none" stroke={`url(#${id})`} strokeWidth="7" strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: reduce ? target : c }} animate={{ strokeDashoffset: target }} transition={{ duration: 1.5, delay: 0.25, ease: EASE }}
          style={{ filter: "drop-shadow(0 0 6px rgba(255,138,42,.55))" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={cn("font-display font-bold leading-none tracking-[-0.04em] text-[#fff]", size === "md" ? "text-[3.2rem]" : "text-[2.2rem]")}><CountUp value={pct} duration={1.5} /><span className={size === "md" ? "text-2xl" : "text-lg"}>&nbsp;%</span></span>
        <span className="mt-1.5 max-w-[7.5rem] text-[12px] font-semibold leading-tight text-[rgba(255,255,255,.7)]">{label}</span>
      </div>
    </div>
  )
}

/** Boîte d'encre posée dans un héros (pour une jauge, un aperçu…) */
export function InkBox({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("ss-dark relative rounded-[1.6rem] border border-[rgba(255,255,255,.1)] bg-[rgba(15,15,16,.88)] p-5 shadow-[0_30px_60px_-30px_rgba(0,0,0,.8)] backdrop-blur sm:p-6", className)}>{children}</div>
}

/** Sous la jauge du jour J (fond sombre) : d'où l'on part aujourd'hui, où l'on arrive si l'on suit le plan */
export function GapToExam({ today, ready, className }: { today: number; ready: number; className?: string }) {
  const reduce = useReducedMotion()
  const t = Math.max(0, Math.min(100, today)), r = Math.max(t, Math.min(100, ready))
  return (
    <div className={cn("text-left", className)}>
      <div className="flex items-end justify-between gap-3">
        <p className="text-[12px] font-semibold text-[rgba(255,255,255,.7)]">Aujourd&apos;hui<b className="block font-display text-xl leading-tight text-[#fff]"><CountUp value={t} />&nbsp;%</b></p>
        <p className="text-right text-[12px] font-semibold text-[rgba(255,255,255,.7)]">Le jour J<b className="block font-display text-xl leading-tight text-[#ffd400]"><CountUp value={r} />&nbsp;%</b></p>
      </div>
      <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-[rgba(255,255,255,.1)]" aria-hidden>
        <motion.div className="absolute inset-y-0 left-0 rounded-full bg-[rgba(255,214,0,.28)]"
          initial={{ width: reduce ? `${r}%` : 0 }} animate={{ width: `${r}%` }} transition={{ duration: 1.2, delay: 0.3, ease: EASE }} />
        <motion.div className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#ff4d1f,#ff9f1c)]"
          initial={{ width: reduce ? `${t}%` : 0 }} animate={{ width: `${t}%` }} transition={{ duration: 1.2, delay: 0.15, ease: EASE }} />
      </div>
      <p className="mt-2 text-[12px] leading-snug text-[rgba(255,255,255,.7)]">Le jour J, si tu suis ton plan chaque soir. Le calcul suppose des révisions « moyennes ».</p>
    </div>
  )
}
