"use client"

// Le jardin zen de l'élève, dessiné en SVG (1000 × 600).
// Les éléments apparaissent selon les minutes de focus, le cerisier fleurit selon la régularité.

import { forwardRef, useMemo } from "react"
import { motion } from "framer-motion"
import { FujiManga } from "@/components/fuji-manga"
import { bloom as bloomOf, unlocked, type GardenItemId } from "@/lib/garden"

const PAL = {
  day: {
    skyTop: "#ffd6e2", skyBot: "#fff1e6", wall: "#f1e3d6", wallShade: "#e2cfc0", roof: "#6b5690", roofLine: "#4a3366",
    sand: "#f7ebdf", rake: "#e4d0bf", rock: "#9a8fab", rockDark: "#73688a", rockLight: "#b9afc8",
    moss: "#8fb07a", mossDark: "#6f9160", bamboo: "#8cbf78", bambooDark: "#5c8f52", leaf: "#7fb06a",
    water: "#a8d0e2", waterDark: "#82b2cb", waterLight: "#d6ecf5", red: "#d94a62", redDark: "#a93349",
    trunk: "#6a4a5a", blossom: ["#f7b2c8", "#fbd0dd", "#f49ab8"], azalea: "#e8709c", bush: "#7da467", bushDark: "#5f8a50",
    wood: "#8a5a48", roofP: "#4a3366", paper: "#fff3dc", glow: "#ffd98a", ink: "#4a3366", koi: ["#ff8a4c", "#ffffff"],
  },
  night: {
    skyTop: "#1b0e2c", skyBot: "#4a1f52", wall: "#3b2a50", wallShade: "#2e2040", roof: "#1d1130", roofLine: "#120a1f",
    sand: "#3a2a4a", rake: "#4c3a5e", rock: "#5d5072", rockDark: "#40354f", rockLight: "#76698c",
    moss: "#3f5f4a", mossDark: "#2f4a3a", bamboo: "#3f6a4c", bambooDark: "#2c4f38", leaf: "#3c6448",
    water: "#2d4066", waterDark: "#1f2d4c", waterLight: "#4a6496", red: "#b8405a", redDark: "#86293f",
    trunk: "#2b1a32", blossom: ["#e9a6c0", "#f3c2d4", "#dd8fb0"], azalea: "#c05a86", bush: "#35573f", bushDark: "#263f2e",
    wood: "#5a3a3a", roofP: "#140a22", paper: "#ffe0a8", glow: "#ffcf7a", ink: "#140a20", koi: ["#ff9a5c", "#fbeee6"],
  },
}

function Appear({ show, children, delay = 0 }: { show: boolean; children: React.ReactNode; delay?: number }) {
  if (!show) return null
  return (
    <motion.g initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay }}>
      {children}
    </motion.g>
  )
}

/** Branches et fleurs d'un cerisier. size : 1 = jeune, 1.8 = grand */
function CherryTree({ x, y, size, bloom, c }: { x: number; y: number; size: number; bloom: number; c: typeof PAL.day }) {
  const clusters = useMemo(() => {
    const pts: [number, number, number][] = []
    for (let i = 0; i < 46; i++) {
      const a = (i * 137.5 * Math.PI) / 180
      const r = Math.sqrt(i / 46)
      pts.push([Math.cos(a) * r * 95, Math.sin(a) * r * 48 - 10, 14 + (i % 4) * 4])
    }
    return pts
  }, [])
  const shown = Math.round(clusters.length * bloom)
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {/* Tronc et branches */}
      <path d="M-6 0 C -8 -30, -2 -52, -10 -78 C -30 -86, -52 -92, -78 -88 M-9 -72 C 2 -92, 24 -104, 58 -100 M-8 -60 C -26 -64, -44 -70, -60 -66 M-6 -40 C 10 -50, 34 -54, 52 -60 M-9 -78 C -8 -96, -2 -110, 10 -122"
        fill="none" stroke={c.trunk} strokeWidth="5" strokeLinecap="round" />
      <path d="M-7 0 C -10 -24, -4 -50, -10 -78 L -2 -78 C 2 -50, 6 -24, 7 0 Z" fill={c.trunk} />
      {/* Fleurs */}
      <g transform="translate(-6 -88)">
        {clusters.slice(0, shown).map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill={c.blossom[i % 3]} opacity={0.92} />
        ))}
      </g>
    </g>
  )
}

type Props = { points: number; active7: number; day: boolean; className?: string }

export const ZenGarden = forwardRef<SVGSVGElement, Props>(function ZenGarden({ points, active7, day, className }, ref) {
  const c = day ? PAL.day : PAL.night
  const has = unlocked(points)
  const h = (id: GardenItemId) => has.has(id)
  const bloom = bloomOf(active7)
  const stars = useMemo(() => Array.from({ length: 30 }, (_, i) => ({ x: (i * 131) % 1000, y: ((i * 67) % 200) + 8, r: i % 4 === 0 ? 1.6 : 1 })), [])

  return (
    <svg ref={ref} viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" className={className}
      xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Jardin zen">
      <defs>
        <linearGradient id="zgSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.skyTop} /><stop offset="1" stopColor={c.skyBot} />
        </linearGradient>
        <radialGradient id="zgGlow"><stop offset="0" stopColor={c.glow} stopOpacity=".75" /><stop offset="1" stopColor={c.glow} stopOpacity="0" /></radialGradient>
        <radialGradient id="zgOrb"><stop offset="0" stopColor={day ? "#fff0c4" : "#f7c8d8"} stopOpacity={day ? 0.9 : 0.45} /><stop offset="1" stopColor={day ? "#ffd59e" : "#f7c8d8"} stopOpacity="0" /></radialGradient>
        <clipPath id="zgPond"><ellipse cx="780" cy="500" rx="165" ry="50" /></clipPath>
        <mask id="zgMoon"><circle cx="170" cy="90" r="26" fill="#fff" /><circle cx="181" cy="82" r="23" fill="#000" /></mask>
      </defs>

      {/* Ciel */}
      <rect width="1000" height="330" fill="url(#zgSky)" />
      {!day && stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#f3e9f0" opacity={0.3 + (i % 5) * 0.12} />)}
      <circle cx="170" cy="92" r="120" fill="url(#zgOrb)" />
      {day ? <circle cx="170" cy="92" r="38" fill="#ffd9a3" /> : <circle cx="170" cy="90" r="26" fill="#f6e7ef" mask="url(#zgMoon)" />}

      {/* Le Fuji au loin */}
      <g transform="translate(720 262) scale(.5) translate(-500 -600)" opacity={day ? 0.85 : 0.9}>
        <FujiManga day={day} uid={`zgFuji${day ? "d" : "n"}`} />
      </g>

      {/* Mur de terre et tuiles */}
      <rect x="0" y="258" width="1000" height="66" fill={c.wall} />
      <rect x="0" y="306" width="1000" height="18" fill={c.wallShade} />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={i * 90 + 30} y1="262" x2={i * 90 + 30} y2="322" stroke={c.wallShade} strokeWidth="2" />)}
      <path d="M-10 262 L1010 262 L998 244 L2 244 Z" fill={c.roof} />
      {Array.from({ length: 50 }, (_, i) => <line key={i} x1={i * 21} y1="245" x2={i * 21 - 3} y2="261" stroke={c.roofLine} strokeWidth="1.4" opacity=".6" />)}

      {/* Sol de sable ratissé */}
      <rect x="0" y="322" width="1000" height="278" fill={c.sand} />
      {Array.from({ length: 11 }, (_, i) => {
        const y = 342 + i * 25
        return <path key={i} d={`M0 ${y} Q 250 ${y - 6} 500 ${y} T 1000 ${y}`} fill="none" stroke={c.rake} strokeWidth="2.2" />
      })}

      {/* Lampions suspendus */}
      <Appear show={h("lampions")}>
        <path d="M40 270 Q 500 330 960 270" fill="none" stroke={c.ink} strokeWidth="1.6" opacity=".6" />
        {Array.from({ length: 9 }, (_, i) => {
          const t = (i + 1) / 10, x = 40 + 920 * t, y = 270 + 4 * 30 * t * (1 - t) * 2.4
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              {!day && <circle r="26" fill="url(#zgGlow)" />}
              <line y1="0" y2="6" stroke={c.ink} strokeWidth="1.4" />
              <ellipse cy="18" rx="10" ry="13" fill={i % 2 ? c.red : c.paper} stroke={c.ink} strokeWidth="1" />
              <rect x="-5" y="4" width="10" height="3" fill={c.ink} /><rect x="-5" y="30" width="10" height="3" fill={c.ink} />
            </g>
          )
        })}
      </Appear>

      {/* Torii */}
      <Appear show={h("torii")}>
        <g transform="translate(610 326)">
          <rect x="-34" y="-86" width="8" height="86" fill={c.red} /><rect x="26" y="-86" width="8" height="86" fill={c.red} />
          <rect x="-44" y="-70" width="88" height="7" fill={c.red} />
          <path d="M-58 -88 Q 0 -80 58 -88 L 60 -96 Q 0 -88 -60 -96 Z" fill={c.redDark} />
          <rect x="-3" y="-86" width="6" height="16" fill={c.red} />
        </g>
      </Appear>

      {/* Pavillon de thé */}
      <Appear show={h("pavillon")}>
        <g transform="translate(905 340)">
          <rect x="-70" y="-6" width="140" height="10" fill={c.wood} />
          {[-58, -20, 20, 58].map(x => <rect key={x} x={x - 3} y="-58" width="6" height="54" fill={c.wood} />)}
          <rect x="-58" y="-50" width="116" height="40" fill={c.paper} opacity={day ? 0.85 : 0.6} />
          {!day && <rect x="-58" y="-50" width="116" height="40" fill={c.glow} opacity=".35" />}
          {[-29, 0, 29].map(x => <line key={x} x1={x} y1="-50" x2={x} y2="-10" stroke={c.wood} strokeWidth="2" />)}
          <path d="M-92 -56 Q -60 -64 -40 -96 L 40 -96 Q 60 -64 92 -56 Z" fill={c.roofP} />
          <path d="M-40 -96 L 0 -112 L 40 -96 Z" fill={c.roofP} />
        </g>
      </Appear>

      {/* Bambous */}
      <Appear show={h("bambous")}>
        {[36, 62, 92, 118, 146].map((x, i) => (
          <g key={x}>
            <line x1={x} y1={350 + (i % 2) * 8} x2={x + (i % 2 ? 4 : -3)} y2={150 + (i * 23) % 50} stroke={i % 2 ? c.bamboo : c.bambooDark} strokeWidth="8" strokeLinecap="round" />
            {[0.25, 0.5, 0.75].map(t => <line key={t} x1={x - 5} x2={x + 5} y1={350 - t * 190} y2={350 - t * 190} stroke={c.bambooDark} strokeWidth="2" />)}
            {[0.6, 0.85].map(t => (
              <path key={t} d={`M${x} ${350 - t * 190} q ${i % 2 ? 30 : -30} -8 ${i % 2 ? 46 : -46} 6 q ${i % 2 ? -20 : 20} -2 ${i % 2 ? -46 : 46} -6`} fill={c.leaf} />
            ))}
          </g>
        ))}
      </Appear>

      {/* Cerisier (jeune, puis grand) */}
      <Appear show={h("cerisier") && !h("grand-cerisier")}><CherryTree x={250} y={392} size={1} bloom={bloom} c={c} /></Appear>
      <Appear show={h("grand-cerisier")}><CherryTree x={250} y={400} size={1.75} bloom={bloom} c={c} /></Appear>

      {/* Cascade */}
      <Appear show={h("cascade")}>
        <g>
          <path d="M866 484 C 856 446, 868 404, 894 382 C 918 362, 960 364, 976 392 C 992 422, 986 458, 978 484 Z" fill={c.rock} />
          <path d="M894 382 C 918 362, 960 364, 976 392 C 952 384, 922 384, 902 398 Z" fill={c.rockLight} />
          <path d="M954 400 C 972 420, 976 452, 970 484 L 958 484 C 962 456, 960 428, 948 408 Z" fill={c.rockDark} opacity=".6" />
          <path d="M912 388 C 910 424, 914 454, 910 490 L 944 490 C 940 454, 944 424, 942 388 Z" fill={c.waterLight} opacity=".95" />
          <motion.path d="M918 392 C 917 424, 919 456, 917 488 M927 392 V 488 M936 392 C 937 424, 935 456, 937 488" fill="none" stroke={c.water} strokeWidth="2.4" strokeDasharray="10 8"
            animate={{ strokeDashoffset: [0, -36] }} transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }} />
          <ellipse cx="927" cy="492" rx="30" ry="7" fill={c.waterLight} opacity=".9" />
          <circle cx="908" cy="490" r="4" fill={c.waterLight} /><circle cx="947" cy="491" r="3.5" fill={c.waterLight} />
        </g>
      </Appear>

      {/* Étang, carpes koï et pont */}
      <Appear show={h("etang")}>
        <ellipse cx="780" cy="502" rx="172" ry="56" fill={c.rockDark} opacity=".5" />
        <ellipse cx="780" cy="500" rx="165" ry="50" fill={c.water} />
        <ellipse cx="780" cy="508" rx="150" ry="38" fill={c.waterDark} opacity=".45" />
        <path d="M690 490 q 20 -6 40 0 M800 480 q 24 -6 48 0 M740 516 q 18 -5 36 0" stroke={c.waterLight} strokeWidth="2" fill="none" strokeLinecap="round" />
        {[[680, 512, 14], [860, 490, 11], [720, 478, 9]].map(([x, y, r]) => (
          <g key={x}><ellipse cx={x} cy={y} rx={r} ry={r * 0.45} fill={c.moss} /><circle cx={x + r * 0.3} cy={y - 2} r="3" fill={c.blossom[0]} /></g>
        ))}
        {[[610, 506, 16], [640, 532, 12], [930, 512, 15], [948, 488, 10]].map(([x, y, r]) => (
          <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.6} fill={c.rock} />
        ))}
      </Appear>
      <Appear show={h("koi")}>
        <g clipPath="url(#zgPond)">
          {[0, 1].map(k => (
            <g key={k}>
              <g>
                <path d="M0 0 C 6 -6, 20 -6, 26 0 C 20 6, 6 6, 0 0 Z M26 0 L 36 -7 L 34 0 L 36 7 Z" fill={c.koi[k]} />
                <circle cx="10" cy="-1" r="3" fill={c.koi[1 - k]} opacity=".8" />
                <animateMotion dur={k ? "19s" : "14s"} repeatCount="indefinite" rotate="auto-reverse"
                  path={k ? "M900 500 C 860 470, 700 470, 660 500 C 700 530, 860 530, 900 500 Z" : "M680 505 C 720 530, 860 528, 880 500 C 850 474, 710 476, 680 505 Z"} />
              </g>
            </g>
          ))}
        </g>
      </Appear>
      <Appear show={h("pont")}>
        <g>
          <path d="M680 504 Q 780 420 880 504" fill="none" stroke={c.redDark} strokeWidth="14" strokeLinecap="round" />
          <path d="M680 500 Q 780 416 880 500" fill="none" stroke={c.red} strokeWidth="10" strokeLinecap="round" />
          <path d="M684 480 Q 780 396 876 480" fill="none" stroke={c.red} strokeWidth="4" strokeLinecap="round" />
          {[0.04, 0.25, 0.5, 0.75, 0.96].map(t => {
            // même courbe que le tablier : y = 500 - 168·t·(1 - t)
            const x = 680 + 200 * t, y = 500 - 168 * t * (1 - t)
            return <line key={t} x1={x} y1={y} x2={x} y2={y - 20} stroke={c.red} strokeWidth="4" strokeLinecap="round" />
          })}
        </g>
      </Appear>

      {/* Lanterne de pierre */}
      <Appear show={h("lanterne")}>
        <g transform="translate(372 470)">
          {!day && <circle cy="-62" r="60" fill="url(#zgGlow)" />}
          <rect x="-26" y="-8" width="52" height="10" rx="3" fill={c.rockDark} />
          <rect x="-8" y="-46" width="16" height="40" fill={c.rock} />
          <rect x="-22" y="-56" width="44" height="10" rx="2" fill={c.rockDark} />
          <rect x="-17" y="-84" width="34" height="28" fill={c.rock} />
          <rect x="-9" y="-78" width="18" height="16" fill={day ? c.rockDark : c.glow} opacity={day ? 0.6 : 1} />
          <path d="M-34 -84 Q 0 -100 34 -84 L 26 -94 Q 0 -106 -26 -94 Z" fill={c.rockDark} />
          <circle cy="-106" r="7" fill={c.rock} />
        </g>
      </Appear>

      {/* Jardin de pierres : cercles ratissés et rochers */}
      <Appear show={h("pierre")}>
        <ellipse cx="510" cy="470" rx="160" ry="48" fill={c.sand} />
        {[60, 92, 124, 156].map(r => <ellipse key={r} cx="510" cy="470" rx={r} ry={r * 0.3} fill="none" stroke={c.rake} strokeWidth="2.2" />)}
        <path d="M466 480 C 462 446, 486 422, 510 420 C 538 418, 558 444, 554 480 Z" fill={c.rock} />
        <path d="M486 436 C 496 426, 516 424, 530 432 C 518 434, 500 440, 492 450 Z" fill={c.rockLight} />
        <path d="M510 420 C 538 418, 558 444, 554 480 L 532 480 C 536 452, 528 432, 510 420 Z" fill={c.rockDark} opacity=".55" />
        <path d="M556 484 C 556 466, 570 458, 584 460 C 598 462, 604 474, 602 486 Z" fill={c.rock} />
        <path d="M584 460 C 598 462, 604 474, 602 486 L 592 486 C 594 474, 590 466, 584 460 Z" fill={c.rockDark} opacity=".55" />
      </Appear>
      <Appear show={h("mousse")}>
        <ellipse cx="490" cy="482" rx="36" ry="8" fill={c.moss} />
        <ellipse cx="540" cy="484" rx="20" ry="6" fill={c.mossDark} />
        <ellipse cx="590" cy="488" rx="22" ry="6" fill={c.moss} />
        <ellipse cx="372" cy="474" rx="34" ry="8" fill={c.moss} opacity={h("lanterne") ? 1 : 0} />
      </Appear>

      {/* Azalées */}
      <Appear show={h("azalees")}>
        {[[110, 566, 1.1], [300, 580, 0.9], [640, 584, 1]].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <ellipse cx="0" cy="0" rx="58" ry="26" fill={c.bushDark} />
            <ellipse cx="-14" cy="-8" rx="42" ry="22" fill={c.bush} />
            {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={-44 + ((i * 29) % 88)} cy={-18 + ((i * 13) % 24)} r="4.5" fill={c.azalea} />)}
          </g>
        ))}
      </Appear>
    </svg>
  )
})
