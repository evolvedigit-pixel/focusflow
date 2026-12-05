"use client"

// Page TEMPORAIRE (non commitée) : scène de la vidéo promo, pilotée image par image via window.__setT(t).

import { useEffect, useState } from "react"
import { flushSync } from "react-dom"
import { CheckSquare, Flame, BookOpen, Trophy, Target, Calendar, Coins, Zap } from "lucide-react"
import { LogoMark } from "@/components/logo"
import { GroundTile, ITEM_ART, GLOWS, p, shade } from "@/components/town-art"
import { ItemPreview } from "@/components/town-map"
import { ITEM, SIZE, coinsFor } from "@/lib/town"

const DURATION = 32

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
const easeInOut = (x: number) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
const back = (x: number) => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }
/** opacité d'une scène [a, b] avec fondu */
const vis = (t: number, a: number, b: number, f = 0.45) => Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b))

const display = { fontFamily: "var(--font-display)" }

// ── Pétales, pilotés par t ────────────────────────────────────────────────
function Petals({ t, n = 16 }: { t: number; n?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: n }, (_, i) => {
        const r = (k: number) => { const s = Math.sin(i * 91.7 + k * 13.3) * 43758.5; return s - Math.floor(s) }
        const speed = 60 + r(1) * 70, x0 = r(2) * 540, ph = r(3) * 960
        const y = ((t * speed + ph) % 1060) - 60
        const x = x0 + Math.sin(t * (0.8 + r(4)) + i) * 30
        const rot = t * (60 + r(5) * 120) + i * 40
        const s = 0.6 + r(6) * 0.8
        return <span key={i} className="absolute block" style={{ left: x, top: y, width: 10 * s, height: 7 * s, borderRadius: "70% 0 70% 0",
          background: "linear-gradient(135deg,#ffd1e0,#f7a1bd)", opacity: 0.75, transform: `rotate(${rot}deg)` }} />
      })}
    </div>
  )
}

// ── Scène 1 : titre ──────────────────────────────────────────────────────
function Title({ t }: { t: number }) {
  const a = easeOut(seg(t, 0.1, 1.1)), b = easeOut(seg(t, 0.7, 1.6)), c = easeOut(seg(t, 1.3, 2.2))
  return (
    <div className="flex h-full flex-col items-center justify-center px-10 text-center">
      <div style={{ transform: `scale(${0.6 + 0.4 * back(a)})`, opacity: a }}>
        <LogoMark size={150} className="drop-shadow-[0_20px_60px_rgba(247,182,200,0.45)]" />
      </div>
      <h1 className="mt-8 text-7xl font-black text-white" style={{ ...display, opacity: b, transform: `translateY(${(1 - b) * 30}px)` }}>Kanzen</h1>
      <p className="mt-5 text-[26px] font-semibold leading-snug text-white/85" style={{ opacity: c, transform: `translateY(${(1 - c) * 24}px)` }}>
        Révise mieux.<br /><span className="text-brand">Fais pousser ton jardin.</span>
      </p>
    </div>
  )
}

function Caption({ t, a, step, children }: { t: number; a: number; step?: string; children: React.ReactNode }) {
  const k = easeOut(seg(t, a, a + 0.6))
  return (
    <div className="px-8 text-center" style={{ opacity: k, transform: `translateY(${(1 - k) * 26}px)` }}>
      {step && <div className="mb-3 inline-block rounded-full bg-brand/15 px-4 py-1 text-[15px] font-bold uppercase tracking-[0.18em] text-brand">{step}</div>}
      <h2 className="text-[38px] font-black leading-[1.12] text-white" style={display}>{children}</h2>
    </div>
  )
}

// ── Scène 2 : focus ──────────────────────────────────────────────────────
function Focus({ t }: { t: number }) {
  const A = 3.6
  const prog = easeInOut(seg(t, A + 0.8, A + 3.6))
  const left = Math.round(50 * 60 * (1 - prog))
  const time = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`
  const angle = Math.PI * (1 - prog)
  const sx = 60 + 50 * Math.cos(angle), sy = 58 - 50 * Math.sin(angle)
  const done = seg(t, A + 3.6, A + 4.2)
  const gain = coinsFor(50)
  return (
    <div className="flex h-full flex-col items-center justify-center gap-10">
      <Caption t={t} a={A} step="Étape 1">Lance une session<br />de focus</Caption>
      <div className="relative w-[380px]" style={{ opacity: seg(t, A + 0.3, A + 0.9) }}>
        <svg width="380" height="200" viewBox="0 0 120 64" className="absolute inset-x-0 top-0">
          <path d="M10 58 A50 50 0 0 1 110 58" fill="none" strokeDasharray="1.5 4" strokeLinecap="round" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
          <path d="M10 58 A50 50 0 0 1 110 58" fill="none" stroke="var(--brand)" strokeWidth="1.6" strokeLinecap="round" pathLength={1} strokeDasharray={`${prog} 1`} />
          <circle cx={sx} cy={sy} r="8" fill="var(--gold)" opacity="0.28" />
          <circle cx={sx} cy={sy} r="4.2" fill="var(--gold)" />
        </svg>
        <div className="relative pt-[92px] text-center">
          <div className="text-[92px] font-bold tabular-nums leading-none text-white" style={display}>{time}</div>
          <div className="mt-3 text-xl text-white/70">Travail profond · <span className="font-semibold text-brand">Maths</span></div>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-full bg-gold/15 px-7 py-3.5 text-[30px] font-black text-gold"
        style={{ opacity: done, transform: `scale(${0.6 + 0.4 * back(done)})` }}>
        <Coins className="h-8 w-8" /> +{gain} pièces
      </div>
    </div>
  )
}

// ── Scène 3–4 : le jardin se construit ───────────────────────────────────
const GROUND: { x: number; y: number; kind: string }[] = [
  ...[2, 3, 4, 5, 6, 7, 8, 9].map(y => ({ x: 5, y, kind: "chemin" })),
  { x: 7, y: 2, kind: "eau" }, { x: 8, y: 2, kind: "koi" }, { x: 7, y: 3, kind: "eau" }, { x: 8, y: 3, kind: "eau" }, { x: 9, y: 2, kind: "eau" }, { x: 9, y: 3, kind: "koi" },
  { x: 1, y: 7, kind: "sable" }, { x: 2, y: 7, kind: "sable" }, { x: 1, y: 8, kind: "sable" }, { x: 2, y: 8, kind: "sable" },
  { x: 3, y: 8, kind: "fleurs" }, { x: 0, y: 4, kind: "fleurs" }, { x: 4, y: 2, kind: "fleurs" }, { x: 8, y: 5, kind: "mousse" }, { x: 7, y: 5, kind: "mousse" },
]
const BUILD: { item: string; x: number; y: number; flip?: boolean }[] = [
  { item: "cerisier", x: 3, y: 3 }, { item: "lanterne", x: 4, y: 5 }, { item: "bambou", x: 0, y: 6 }, { item: "rocher", x: 2, y: 8, flip: true },
  { item: "erable", x: 7, y: 5 }, { item: "torii", x: 5, y: 1 }, { item: "banc", x: 6, y: 6 }, { item: "lampions", x: 6, y: 3 },
  { item: "jizo", x: 4, y: 8 }, { item: "cerisier", x: 0, y: 3, flip: true }, { item: "maison", x: 9, y: 6 }, { item: "pin", x: 3, y: 6 },
  { item: "pavillon", x: 6, y: 8 }, { item: "echoppe", x: 9, y: 8 }, { item: "pagode", x: 1, y: 1 }, { item: "lanterne", x: 6, y: 1 },
]
const B0 = 8.6, BSTEP = 0.42

function Garden({ t }: { t: number }) {
  const night = easeInOut(seg(t, 17.4, 18.6))
  const items = BUILD.map((b, i) => ({ ...b, i, k: seg(t, B0 + 0.5 + i * BSTEP, B0 + 0.5 + i * BSTEP + 0.38) }))
    .filter(o => o.k > 0)
    .sort((a, b) => { const A = ITEM[a.item], B = ITEM[b.item]; return (a.x + A.w / 2 + a.y + A.d / 2) - (b.x + B.w / 2 + b.y + B.d / 2) || a.x - b.x })
  const spent = BUILD.reduce((s, b, i) => s + (seg(t, B0 + 0.5 + i * BSTEP, B0 + 0.5 + i * BSTEP + 0.05) >= 1 ? ITEM[b.item].price : 0), 0)
  const coins = 5400 - spent
  const earth = "#a77b58"
  const zoom = 1 + 0.06 * easeInOut(seg(t, B0, 21))
  const cap2 = vis(t, B0, 17.6, 0.5), cap3 = seg(t, 17.6, 18.2)
  return (
    <div className="relative flex h-full flex-col items-center justify-center">
      <div className="absolute inset-x-0 top-[120px]">
        <div className="absolute inset-x-0" style={{ opacity: cap2 }}><Caption t={t} a={B0} step="Étape 2">Construis ton<br />jardin japonais</Caption></div>
        <div className="absolute inset-x-0" style={{ opacity: cap3 }}><Caption t={t} a={17.6}>Le soir,<br />il s&apos;illumine ✨</Caption></div>
      </div>
      <div className="absolute left-1/2 top-[330px] flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/35 px-5 py-2 text-2xl font-black text-gold"
        style={{ opacity: seg(t, B0 + 0.3, B0 + 0.8) }}>
        <Coins className="h-6 w-6" /> {coins.toLocaleString("fr-FR")}
      </div>
      <svg viewBox="-350 -165 700 510" className="absolute left-[-60px] top-[360px] w-[660px]" style={{ transform: `scale(${zoom})`, transformOrigin: "50% 50%" }}>
        <defs><filter id="pv-glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="6" /></filter></defs>
        <g style={{ filter: `brightness(${1 - 0.42 * night}) saturate(${1 - 0.2 * night}) hue-rotate(${-12 * night}deg)` }}>
        <polygon points={[p(0, SIZE), p(SIZE, SIZE), p(SIZE, SIZE, -16), p(0, SIZE, -16)].map(a => a.join(",")).join(" ")} fill={earth} />
        <polygon points={[p(SIZE, 0), p(SIZE, SIZE), p(SIZE, SIZE, -16), p(SIZE, 0, -16)].map(a => a.join(",")).join(" ")} fill={shade(earth, -0.2)} />
        <polygon points={[p(0, SIZE), p(SIZE, SIZE), p(SIZE, SIZE, -4), p(0, SIZE, -4)].map(a => a.join(",")).join(" ")} fill="#6fae4d" />
        <polygon points={[p(SIZE, 0), p(SIZE, SIZE), p(SIZE, SIZE, -4), p(SIZE, 0, -4)].map(a => a.join(",")).join(" ")} fill="#5e9a41" />
        {Array.from({ length: SIZE * SIZE }, (_, n) => {
          const x = n % SIZE, y = Math.floor(n / SIZE)
          return <GroundTile key={n} x={x} y={y} kind={GROUND.find(g => g.x === x && g.y === y)?.kind ?? "herbe"} />
        })}
        {items.map(o => {
          const it = ITEM[o.item], [tx, ty] = p(o.x + it.w / 2, o.y + it.d / 2)
          const s = back(o.k), drop = (1 - easeOut(o.k)) * -60
          return (
            <g key={o.i} transform={`translate(${tx} ${ty + drop}) scale(${(o.flip ? -1 : 1) * s} ${s})`} opacity={clamp(o.k * 3)}>
              {ITEM_ART[o.item]?.()}
            </g>
          )
        })}
        </g>
        {night > 0 && (
          <g style={{ pointerEvents: "none" }}>
            {items.filter(o => GLOWS[o.item]).map(o => {
              const it = ITEM[o.item], [tx, ty] = p(o.x + it.w / 2, o.y + it.d / 2)
              const flick = 0.85 + 0.15 * Math.sin(t * 7 + o.i)
              return (
                <g key={o.i} transform={`translate(${tx} ${ty})${o.flip ? " scale(-1 1)" : ""}`}>
                  {GLOWS[o.item].map(([gx, gy, r, c], j) => <circle key={j} cx={gx} cy={gy} r={r * 0.8} fill={c} opacity={0.7 * night * flick} filter="url(#pv-glow)" style={{ mixBlendMode: "screen" }} />)}
                </g>
              )
            })}
          </g>
        )}
      </svg>
    </div>
  )
}

// ── Scène 5 : boutique ───────────────────────────────────────────────────
const SHOP = ["cerisier", "pont", "torii", "onsen", "pagode", "chateau"]
function Shop({ t }: { t: number }) {
  const A = 21
  return (
    <div className="flex h-full flex-col items-center justify-center gap-10">
      <Caption t={t} a={A}>Plus de 30 éléments<br />à débloquer</Caption>
      <div className="grid grid-cols-2 gap-4 px-10">
        {SHOP.map((id, i) => {
          const k = easeOut(seg(t, A + 0.5 + i * 0.22, A + 1.1 + i * 0.22))
          const it = ITEM[id]
          return (
            <div key={id} className="flex flex-col items-center rounded-3xl border border-line bg-surface/80 p-3"
              style={{ opacity: k, transform: `translateY(${(1 - k) * 40}px) scale(${0.9 + 0.1 * k})` }}>
              <ItemPreview item={id} className="h-[120px] w-[150px]" />
              <div className="mt-1 text-lg font-semibold text-white/90">{it.name}</div>
              <div className="flex items-center gap-1 text-lg font-black text-gold"><Coins className="h-4 w-4" />{it.price}</div>
            </div>
          )
        })}
      </div>
      <p className="px-10 text-center text-xl text-white/75" style={{ opacity: seg(t, A + 2.2, A + 2.8) }}>
        Plus ta session est longue, <b className="text-gold">plus tu gagnes</b>.
      </p>
    </div>
  )
}

// ── Scène 6 : le reste de l'app ──────────────────────────────────────────
const FEATS = [
  { icon: CheckSquare, label: "Tâches" }, { icon: Calendar, label: "Planning" }, { icon: Flame, label: "Habitudes" },
  { icon: Target, label: "Objectifs" }, { icon: BookOpen, label: "Journal" }, { icon: Trophy, label: "Classement" },
]
function App({ t }: { t: number }) {
  const A = 25
  const xp = easeInOut(seg(t, A + 1.2, A + 3))
  return (
    <div className="flex h-full flex-col items-center justify-center gap-8">
      <Caption t={t} a={A}>Tout pour réviser,<br />au même endroit</Caption>
      <div className="w-[460px] overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
        style={{ opacity: seg(t, A + 0.3, A + 0.9), transform: `translateY(${(1 - easeOut(seg(t, A + 0.3, A + 1))) * 40}px)` }}>
        <div className="flex gap-1.5 border-b border-line px-3 py-2"><span className="h-2 w-2 rounded-full bg-white/20" /><span className="h-2 w-2 rounded-full bg-white/20" /><span className="h-2 w-2 rounded-full bg-white/20" /></div>
        <div className="overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/dashboard-night.jpg" alt="" className="block w-full" style={{ transform: `scale(${1 + 0.08 * seg(t, A, A + 4)})`, transformOrigin: "20% 20%" }} />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3 px-8">
        {FEATS.map((f, i) => {
          const k = easeOut(seg(t, A + 0.8 + i * 0.15, A + 1.3 + i * 0.15))
          return (
            <div key={f.label} className="flex items-center gap-2 rounded-2xl border border-line bg-surface/70 px-3 py-2.5 text-[17px] font-semibold text-white/90"
              style={{ opacity: k, transform: `scale(${0.8 + 0.2 * back(k)})` }}>
              <f.icon className="h-5 w-5 text-brand" /> {f.label}
            </div>
          )
        })}
      </div>
      <div className="w-[400px]" style={{ opacity: seg(t, A + 1, A + 1.5) }}>
        <div className="mb-2 flex items-center justify-between text-lg font-bold"><span className="flex items-center gap-1.5 text-gold"><Zap className="h-5 w-5" /> Niveau 7</span><span className="text-white/70">+{Math.round(xp * 120)} XP</span></div>
        <div className="h-3.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-brand to-gold" style={{ width: `${30 + xp * 62}%` }} /></div>
      </div>
    </div>
  )
}

// ── Scène 7 : appel à l'action ───────────────────────────────────────────
function Cta({ t }: { t: number }) {
  const A = 28.7
  const a = easeOut(seg(t, A + 0.1, A + 0.9)), b = easeOut(seg(t, A + 0.6, A + 1.4)), c = easeOut(seg(t, A + 1.1, A + 1.9))
  const pulse = 1 + 0.03 * Math.sin((t - A) * 5) * seg(t, A + 2, A + 2.4)
  return (
    <div className="flex h-full flex-col items-center justify-center px-10 text-center">
      <div style={{ opacity: a, transform: `scale(${0.7 + 0.3 * back(a)})` }}><LogoMark size={120} /></div>
      <h2 className="mt-7 text-6xl font-black text-white" style={{ ...display, opacity: a }}>Kanzen</h2>
      <p className="mt-5 text-[26px] font-semibold leading-snug text-white/85" style={{ opacity: b, transform: `translateY(${(1 - b) * 20}px)` }}>
        Gratuit · sans pub<br />Sur téléphone et ordinateur
      </p>
      <div className="mt-10 rounded-2xl bg-brand px-10 py-5 text-[28px] font-black text-on-brand shadow-[0_20px_60px_rgba(247,182,200,0.35)]"
        style={{ opacity: c, transform: `translateY(${(1 - c) * 20}px) scale(${pulse})` }}>
        Commence aujourd&apos;hui
      </div>
    </div>
  )
}

const SCENES: { a: number; b: number; C: (p: { t: number }) => React.ReactNode }[] = [
  { a: 0, b: 3.7, C: Title },
  { a: 3.5, b: 8.7, C: Focus },
  { a: 8.5, b: 21.1, C: Garden },
  { a: 20.9, b: 25.1, C: Shop },
  { a: 24.9, b: 28.9, C: App },
  { a: 28.7, b: DURATION + 1, C: Cta },
]

export default function PromoVideo() {
  const [t, setT] = useState(0)
  useEffect(() => {
    document.documentElement.dataset.theme = "night"
    const w = window as unknown as { __setT: (x: number) => Promise<void>; __ready: boolean }
    w.__setT = (x: number) => new Promise(res => { flushSync(() => setT(x)); requestAnimationFrame(() => requestAnimationFrame(() => res())) })
    w.__ready = true
    const play = new URLSearchParams(location.search).has("play")
    if (play) { const t0 = performance.now(); let id = 0; const loop = () => { setT(((performance.now() - t0) / 1000) % DURATION); id = requestAnimationFrame(loop) }; loop(); return () => cancelAnimationFrame(id) }
  }, [])
  const hue = 0.5 + 0.5 * Math.sin(t * 0.2)
  return (
    <div className="fixed left-0 top-0 h-[960px] w-[540px] overflow-hidden"
      style={{ background: `radial-gradient(120% 70% at 50% ${20 + hue * 10}%, #3b2350 0%, #1f1729 55%, #120c19 100%)` }}>
      <Petals t={t} />
      {SCENES.map(({ a, b, C }, i) => {
        const o = vis(t, a, b, 0.25)
        if (o <= 0) return null
        return <div key={i} className="absolute inset-0" style={{ opacity: o }}><C t={t} /></div>
      })}
    </div>
  )
}
