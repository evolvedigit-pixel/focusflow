"use client"

// Classement « montagne » : le premier est au sommet du Fuji, les suivants
// s'échelonnent le long du sentier, les autres attendent au pied de la montagne.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { Crown, Flame, Clock, Zap, Loader2, EyeOff, Mountain, ArrowUp } from "lucide-react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { useTheme } from "@/lib/theme"
import { localDay } from "@/lib/xp"
import { FujiManga } from "@/components/fuji-manga"

type Climber = {
  id: string; name: string; avatar_url: string | null; level: number; total_xp: number
  streak: number; hours: number; sessions: number; is_me: boolean; hidden: boolean
}
type Tab = "xp" | "heures" | "streak"

const TABS: { id: Tab; label: string; icon: typeof Zap }[] = [
  { id: "xp", label: "XP", icon: Zap },
  { id: "heures", label: "Heures de focus", icon: Clock },
  { id: "streak", label: "Série", icon: Flame },
]

const value = (u: Climber, tab: Tab) => tab === "xp" ? u.total_xp : tab === "heures" ? Number(u.hours) : u.streak
function fmt(u: Climber, tab: Tab) {
  if (tab === "xp") return `${u.total_xp.toLocaleString("fr-FR")} XP`
  if (tab === "heures") return `${Number(u.hours).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} h`
  return `${u.streak} j`
}
function gap(a: Climber, me: Climber, tab: Tab) {
  const d = value(a, tab) - value(me, tab)
  if (tab === "xp") return `${(d + 1).toLocaleString("fr-FR")} XP`
  if (tab === "heures") return `${Math.max(0.1, d).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} h de focus`
  return `${d + 1} jour${d + 1 > 1 ? "s" : ""} de série`
}

// Repère du décor : 1000 × 640, le sommet du Fuji vers (500, 170).
// Chaque point est l'endroit où le grimpeur pose les pieds, toujours sur la pente.
const W = 1000, H = 640
const SPOTS: [number, number][] = [
  [500, 174], [560, 244], [430, 308], [585, 370], [395, 430], [620, 486], [375, 538],
]
const ON_MOUNTAIN = SPOTS.length
const TRAIL = (() => {
  const pts = [[500, 640] as [number, number], ...[...SPOTS].reverse()]
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
    d += ` C ${x0} ${(y0 + y1) / 2}, ${x1} ${(y0 + y1) / 2}, ${x1} ${y1}`
  }
  return d
})()

const MEDAL = ["var(--gold)", "#d9dbe4", "#d08a5a"]

function Avatar({ u, size }: { u: Climber; size: number }) {
  const [broken, setBroken] = useState(false)
  const initials = u.name.split(/\s+/).map(s => s[0]).join("").slice(0, 2).toUpperCase() || "?"
  if (u.avatar_url && !broken) {
    return <img src={u.avatar_url} alt="" onError={() => setBroken(true)} className="h-full w-full rounded-full object-cover" style={{ width: size, height: size }} />
  }
  return (
    <span className="flex h-full w-full items-center justify-center rounded-full font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.36, background: "color-mix(in srgb, var(--brand) 70%, #2a1530)" }}>
      {initials}
    </span>
  )
}

/** Conversion repère du décor → pixels, avec le même cadrage que preserveAspectRatio="xMidYMax slice" */
function useScene() {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setBox({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])
  const s = Math.max(box.w / W, box.h / H) || 0
  const place = (x: number, y: number) => ({ left: (box.w - W * s) / 2 + x * s, top: box.h - H * s + y * s })
  return { ref, place, ready: box.w > 0, compact: box.w < 520 }
}

function MountainScene({ climbers, tab, day }: { climbers: Climber[]; tab: Tab; day: boolean }) {
  const { ref, place, ready, compact } = useScene()
  const top = climbers.slice(0, ON_MOUNTAIN)
  const stars = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ x: (i * 137) % W, y: ((i * 71) % 260) + 8, r: i % 4 === 0 ? 1.7 : 1 })), [])

  return (
    <div ref={ref} className="relative isolate aspect-[3/4] w-full overflow-hidden rounded-3xl border border-line shadow-[0_24px_60px_rgba(40,10,40,0.18)] sm:aspect-[16/10]"
      style={{ background: day
        ? "linear-gradient(180deg, #ffd3e1 0%, #ffe3da 40%, #fff0e6 70%, #fff8f2 100%)"
        : "linear-gradient(180deg, #160b26 0%, #2a1240 36%, #48204f 64%, #1d1328 100%)" }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <radialGradient id="lbGlow">
            <stop offset="0" stopColor={day ? "#fff1c9" : "#f7c8d8"} stopOpacity={day ? 0.95 : 0.5} />
            <stop offset="1" stopColor={day ? "#ffd59e" : "#f7c8d8"} stopOpacity="0" />
          </radialGradient>
          <mask id="lbCrescent"><circle cx="790" cy="92" r="30" fill="#fff" /><circle cx="803" cy="83" r="27" fill="#000" /></mask>
        </defs>
        {day ? (
          <>
            <circle cx="790" cy="96" r="150" fill="url(#lbGlow)" />
            <circle cx="790" cy="96" r="44" fill="#ffd9a3" />
          </>
        ) : (
          <>
            {stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#f3e9f0" opacity={0.3 + (i % 5) * 0.12} />)}
            <circle cx="790" cy="92" r="120" fill="url(#lbGlow)" />
            <circle cx="790" cy="92" r="30" fill="#f6e7ef" mask="url(#lbCrescent)" />
          </>
        )}
        {/* Le Fuji, agrandi pour que le sommet touche le ciel */}
        <g transform="translate(500 640) scale(1.72) translate(-500 -600)">
          <FujiManga day={day} uid={`lb${day ? "d" : "n"}`} />
        </g>
        {/* Sentier des grimpeurs */}
        <path d={TRAIL} fill="none" stroke={day ? "rgba(74,51,102,.35)" : "rgba(246,238,244,.35)"} strokeWidth="3" strokeDasharray="2 10" strokeLinecap="round" />
        {/* Drapeau planté au sommet */}
        <g transform="translate(548 176)">
          <line x1="0" y1="0" x2="0" y2="-74" stroke={day ? "#4a3366" : "#efe4f1"} strokeWidth="3" strokeLinecap="round" />
          <motion.path d="M1 -73 C 18 -78, 30 -64, 50 -70 L 50 -44 C 30 -38, 18 -52, 1 -47 Z" fill="var(--brand)"
            animate={{ skewY: [0, -4, 0, 3, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} />
        </g>
      </svg>

      {/* Nuages qui passent */}
      {[{ top: "34%", d: 70, delay: 0, w: 120 }, { top: "58%", d: 95, delay: -40, w: 160 }].map((c, i) => (
        <motion.div key={i} aria-hidden="true" className="pointer-events-none absolute h-6 rounded-full blur-[1px]"
          style={{ top: c.top, width: c.w, background: day ? "rgba(255,255,255,.75)" : "rgba(80,50,105,.55)" }}
          initial={{ left: "-20%" }} animate={{ left: "110%" }} transition={{ duration: c.d, delay: c.delay, repeat: Infinity, ease: "linear" }} />
      ))}

      {/* Les grimpeurs */}
      {ready && (
        <AnimatePresence>
          {top.map((u, i) => {
            const [x, y] = SPOTS[i]
            const p = place(x, y)
            const size = i === 0 ? (compact ? 52 : 64) : compact ? 38 : 48
            const ring = MEDAL[i] ?? (u.is_me ? "var(--brand)" : day ? "#ffffff" : "#efe4f1")
            const labelRight = x < 500 // étiquette du côté extérieur du sentier
            return (
              <motion.div key={u.id} className="absolute z-10"
                initial={{ left: place(500, 640).left, top: place(500, 640).top, opacity: 0 }}
                animate={{ left: p.left, top: p.top, opacity: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ type: "spring", stiffness: 70, damping: 16, delay: 0.05 * (ON_MOUNTAIN - i) }}
                style={{ x: "-50%", y: "-100%" }}>
                <div className="relative flex flex-col items-center">
                  {i === 0 && (
                    <motion.span className="absolute -top-6 text-gold drop-shadow" animate={{ y: [0, -3, 0] }} transition={{ duration: 2.4, repeat: Infinity }}>
                      <Crown className={compact ? "h-5 w-5" : "h-6 w-6"} fill="currentColor" />
                    </motion.span>
                  )}
                  <div className={cn("relative rounded-full p-[3px] shadow-lg", u.is_me && "kz-me-pulse")} style={{ background: ring }}>
                    <Avatar u={u} size={size} />
                    <span className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-black"
                      style={{ background: i < 3 ? MEDAL[i] : "var(--panel)", color: i < 3 ? "#2a1530" : "var(--color-white)", border: "2px solid rgba(0,0,0,.12)" }}>
                      {i + 1}
                    </span>
                  </div>
                  {/* Nom et score */}
                  <div className={cn("absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl px-2.5 py-1 text-left shadow-md backdrop-blur-md",
                    labelRight ? "left-full ml-2" : "right-full mr-2")}
                    style={{ background: day ? "rgba(255,250,246,.86)" : "rgba(29,19,40,.78)", border: "1px solid color-mix(in srgb, var(--color-white) 14%, transparent)" }}>
                    <p className={cn("max-w-[110px] truncate font-bold leading-tight text-white sm:max-w-[150px]", compact ? "text-[11px]" : "text-sm")}>
                      {u.is_me ? "Toi" : u.name.split(" ")[0]}
                    </p>
                    <p className={cn("font-semibold leading-tight", compact ? "text-[10px]" : "text-xs", i === 0 ? "text-gold" : "text-white/70")}>{fmt(u, tab)}</p>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      )}

      {/* Légende */}
      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white/80 backdrop-blur-md"
        style={{ background: day ? "rgba(255,250,246,.7)" : "rgba(29,19,40,.6)" }}>
        <Mountain className="h-3.5 w-3.5 text-brand" /> {top.length === 0 ? "Personne n'a encore grimpé" : "Le plus haut mène la cordée"}
      </div>
    </div>
  )
}

export default function LeaderboardPage() {
  const { theme } = useTheme()
  const [users, setUsers] = useState<Climber[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [tab, setTab] = useState<Tab>("xp")

  useEffect(() => {
    createClient().rpc("leaderboard", { p_today: localDay() }).then(({ data, error }) => {
      if (error) { console.error(error); setError(true) }
      setUsers((data as Climber[]) ?? [])
      setLoading(false)
    })
  }, [])

  // Les élèves masqués ne grimpent pas (on montre juste son rang à l'élève concerné)
  const sorted = useMemo(() => [...users].sort((a, b) => value(b, tab) - value(a, tab) || b.total_xp - a.total_xp), [users, tab])
  const visible = sorted.filter(u => !u.hidden)
  const me = sorted.find(u => u.is_me)
  const myRank = me ? sorted.indexOf(me) + 1 : 0
  const ahead = me && myRank > 1 ? sorted[myRank - 2] : null
  const rest = visible.slice(ON_MOUNTAIN)

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold sm:text-3xl">Classement</h1>
        <p className="mt-1 text-white/65">Qui est le plus haut sur la montagne ?</p>
      </motion.div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Classer par">
        {TABS.map(t => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={cn("flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition",
              tab === t.id ? "bg-brand text-on-brand shadow-[0_8px_20px_color-mix(in_srgb,var(--brand)_30%,transparent)]" : "border border-line bg-panel text-white/70 hover:text-white")}>
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex aspect-[3/4] items-center justify-center rounded-3xl border border-line bg-panel sm:aspect-[16/10]"><Loader2 className="h-7 w-7 animate-spin text-brand" /></div>
      ) : error ? (
        <div className="rounded-3xl border border-line bg-panel p-8 text-center text-white/70">Impossible de charger le classement. Réessaie dans un instant.</div>
      ) : (
        <MountainScene climbers={visible} tab={tab} day={theme === "day"} />
      )}

      {/* Ma position */}
      {me && !loading && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-panel p-4 backdrop-blur-xl">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-brand text-lg font-black text-on-brand">{myRank}</div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-white">
              {myRank === 1 ? "Tu es au sommet. Garde ta place !" : `Tu es ${myRank}e sur ${sorted.length}`}
            </p>
            <p className="text-sm text-white/65">
              {ahead ? <><ArrowUp className="mr-1 inline h-3.5 w-3.5 text-brand" />Encore {gap(ahead, me, tab)} pour dépasser {ahead.hidden ? "un élève masqué" : ahead.name.split(" ")[0]}</>
                : `${fmt(me, tab)} · niveau ${me.level}`}
            </p>
          </div>
          {me.hidden && (
            <Link href="/settings" className="flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-white/75 hover:text-white">
              <EyeOff className="h-3.5 w-3.5" /> Masqué pour les autres
            </Link>
          )}
        </motion.div>
      )}

      {/* Au pied de la montagne */}
      {rest.length > 0 && (
        <div className="rounded-2xl border border-line bg-panel p-4 backdrop-blur-xl">
          <h2 className="mb-3 px-1 text-sm font-semibold uppercase tracking-wider text-white/60">Au pied de la montagne</h2>
          <ul className="space-y-1.5">
            {rest.map((u) => {
              const rank = visible.indexOf(u) + 1
              return (
                <li key={u.id} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5",
                  u.is_me ? "bg-[color-mix(in_srgb,var(--brand)_14%,transparent)] ring-1 ring-[color-mix(in_srgb,var(--brand)_40%,transparent)]" : "hover:bg-white/[0.04]")}>
                  <span className="w-6 text-center text-sm font-bold text-white/55">{rank}</span>
                  <span className="flex-shrink-0 overflow-hidden rounded-full"><Avatar u={u} size={34} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-white">{u.is_me ? "Toi" : u.name}</span>
                    <span className="text-xs text-white/55">Niveau {u.level}</span>
                  </span>
                  <span className="text-sm font-bold text-white">{fmt(u, tab)}</span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
