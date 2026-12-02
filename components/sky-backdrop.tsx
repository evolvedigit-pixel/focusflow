"use client"

// Décor de Kanzen : le ciel, le mont Fuji, et un astre qui suit l'heure réelle.
//   Jour (6 h → 18 h)  : le soleil se lève à gauche, passe au zénith à midi, se couche à droite.
//   Soir (18 h → 6 h)  : la lune fait le même trajet de 180°.

import { useMemo } from "react"
import { useNow, useTheme, DAY_START, NIGHT_START } from "@/lib/theme"
import { useSessionSky } from "@/lib/sky-store"

const W = 1000, H = 600
const HORIZON = 520          // ligne d'horizon (en unités du viewBox)
const R = 430                // rayon de la course de l'astre

/** Progression de 0 (lever, à gauche) à 1 (coucher, à droite) */
function arcProgress(now: Date, theme: "day" | "night") {
  const mins = now.getHours() * 60 + now.getMinutes()
  const start = (theme === "day" ? DAY_START : NIGHT_START) * 60
  const p = (((mins - start) % 1440) + 1440) % 1440 / 720
  return Math.min(1, Math.max(0, p))
}

export function SkyBackdrop({ className = "fixed inset-0", petals = true, fujiX = 0.76, soft = false }: { className?: string; petals?: boolean; fujiX?: number; soft?: boolean }) {
  const { theme } = useTheme()
  const now = useNow()
  const day = theme === "day"
  // Pendant une session Focus, l'astre suit la progression de la session (« alchimie »)
  const session = useSessionSky()
  const vivid = session !== null
  const dim = soft && !vivid

  // Position de l'astre sur son demi-cercle
  const orb = useMemo(() => {
    const p = session ? Math.min(1, Math.max(0, session.progress)) : now ? arcProgress(now, theme) : 0.5
    const angle = Math.PI * (1 - p)                    // 180° → 0°
    const x = W / 2 + R * Math.cos(angle)
    const y = HORIZON - R * 0.92 * Math.sin(angle)
    const elevation = Math.sin(angle)                  // 0 à l'horizon, 1 au zénith
    return { x, y, elevation }
  }, [now, theme, session])

  // Plus l'astre est bas, plus la lueur est chaude et grande
  const glow = 1 - orb.elevation * 0.55

  const petalList = useMemo(() => Array.from({ length: 9 }, (_, i) => ({
    left: (i * 37 + 11) % 100,
    delay: (i * 2.7) % 14,
    duration: 14 + (i * 3.1) % 9,
    size: 9 + (i % 3) * 3,
  })), [])

  return (
    <div aria-hidden="true" className={`pointer-events-none -z-10 overflow-hidden ${className}`}
      style={{ background: day
        ? "linear-gradient(180deg, #ffd9e4 0%, #ffe6dc 38%, #fff1e6 66%, #fff8f2 100%)"
        : "linear-gradient(180deg, #1c0f2e 0%, #2e1442 34%, #4a1f52 60%, #1d1328 82%, #150f1d 100%)" }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <radialGradient id="kzSun">
            <stop offset="0" stopColor="#ffe3a3" />
            <stop offset=".5" stopColor="#ffb07a" />
            <stop offset="1" stopColor="#ffb07a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="kzMoonGlow">
            <stop offset="0" stopColor="#f7c8d8" stopOpacity=".55" />
            <stop offset="1" stopColor="#f7c8d8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="kzFuji" x1="0" y1="0" x2="0" y2="1">
            {day
              ? <><stop offset="0" stopColor="#b9a2da" /><stop offset="1" stopColor="#efe2f1" /></>
              : <><stop offset="0" stopColor="#3b2054" /><stop offset="1" stopColor="#150f1d" /></>}
          </linearGradient>
          <linearGradient id="kzMist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={day ? "#fff8f2" : "#150f1d"} stopOpacity="0" />
            <stop offset="1" stopColor={day ? "#fff8f2" : "#150f1d"} />
          </linearGradient>
          <mask id="kzCrescent">
            <circle cx={orb.x} cy={orb.y} r="26" fill="#fff" />
            <circle cx={orb.x + 11} cy={orb.y - 7} r="23" fill="#000" />
          </mask>
        </defs>

        {/* Chemin de la session en cours */}
        {session && (() => {
          const d = `M${W / 2 - R} ${HORIZON} A${R} ${R * 0.92} 0 0 1 ${W / 2 + R} ${HORIZON}`
          return (
            <>
              <path d={d} fill="none" stroke={day ? "rgba(42,21,48,0.18)" : "rgba(246,238,244,0.22)"} strokeWidth="1.6" strokeDasharray="1.5 9" strokeLinecap="round" />
              <path d={d} fill="none" stroke={day ? "#d9487c" : "#f7b6c8"} strokeWidth="2.4" strokeLinecap="round" pathLength={1}
                strokeDasharray={`${Math.max(0.0001, session.progress)} 1`} opacity=".75" style={{ transition: "stroke-dasharray 1s linear" }} />
            </>
          )
        })()}

        {/* Lueur et astre (dessinés avant le Fuji : ils passent derrière) */}
        {day ? (
          <>
            <circle cx={orb.x} cy={orb.y} r={150 + glow * 90} fill="url(#kzSun)" opacity={(0.55 + glow * 0.35) * (dim ? 0.55 : 1)} style={{ transition: "cx 1s linear, cy 1s linear, r 1s linear" }} />
            <g opacity={dim ? 0.55 : 1}>
              <circle cx={orb.x} cy={orb.y} r="46" fill="#ffc98f" style={{ transition: "cx 1s linear, cy 1s linear" }} />
              <circle cx={orb.x} cy={orb.y} r="38" fill="#ffdca8" style={{ transition: "cx 1s linear, cy 1s linear" }} />
            </g>
          </>
        ) : (
          <>
            {Array.from({ length: 26 }, (_, i) => (
              <circle key={i} cx={(i * 137) % W} cy={((i * 71) % 300) + 10} r={i % 4 === 0 ? 1.6 : 1}
                fill="#f3e9f0" opacity={0.25 + (i % 5) * 0.1} />
            ))}
            <circle cx={orb.x} cy={orb.y} r={120} fill="url(#kzMoonGlow)" />
            <circle cx={orb.x} cy={orb.y} r="26" fill="#f6e7ef" mask="url(#kzCrescent)" opacity=".9" />
          </>
        )}

        {/* Mont Fuji */}
        <g transform={`translate(${fujiX * W - 500} 0)`}>
          <path d="M120 600 L410 352 Q440 330 470 328 L530 328 Q560 330 590 352 L880 600 Z" fill="url(#kzFuji)" />
          <path d="M413 350 Q440 330 470 328 L530 328 Q560 330 587 350 L566 380 L548 362 L526 390 L506 364 L486 390 L462 362 L444 378 Z"
            fill={day ? "#ffffff" : "#f3e9f0"} opacity={day ? 1 : 0.85} />
        </g>
        {/* Collines et brume */}
        <path d="M0 600 L0 520 Q160 480 330 515 T680 512 T1000 500 L1000 600 Z" fill={day ? "#f6dfe8" : "#1d1229"} opacity=".9" />
        <rect y="430" width={W} height="170" fill="url(#kzMist)" />
      </svg>

      {/* Pétales de sakura qui tombent */}
      {petals && petalList.map((p, i) => (
        <span key={i} className="kz-petal absolute top-0 block"
          style={{
            left: `${p.left}%`, width: p.size, height: p.size * 0.65,
            borderRadius: "70% 0 70% 0",
            background: day ? "#f08db0" : "#f9c3d3",
            animation: `kz-petal-fall ${p.duration}s linear ${p.delay}s infinite`,
            opacity: 0,
          }} />
      ))}
    </div>
  )
}
