"use client"

// Page TEMPORAIRE : vidéo promo TikTok v2 (coupes rythmées, effets, sous-titres mot par mot).
// Pilotée image par image via window.__setT(t). Les temps sont calés sur un tempo de 120 BPM.

import { useEffect, useState } from "react"
import { flushSync } from "react-dom"
import { CheckSquare, Flame, BookOpen, Trophy, Target, Calendar, Coins, Smartphone, ArrowUp } from "lucide-react"
import { LogoMark } from "@/components/logo"
import { GroundTile, ITEM_ART, GLOWS, p, shade } from "@/components/town-art"
import { ItemPreview } from "@/components/town-map"
import { ITEM, SIZE, coinsFor } from "@/lib/town"

const DURATION = 30

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
const easeInOut = (x: number) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
const back = (x: number) => { const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }
const display = { fontFamily: "var(--font-display)" }
const rnd = (i: number, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }

// ── Sous-titres (texte de la voix off) ──────────────────────────────────
const CAPTIONS: { a: number; b: number; text: string; hide?: boolean }[] = [
  { a: 0.05, b: 2.3, text: "Tu procrastines encore ?", hide: true },
  { a: 2.6, b: 4.6, text: "Lance une session de focus…" },
  { a: 4.7, b: 6.4, text: "…et gagne des pièces." },
  { a: 6.6, b: 9.4, text: "Plus tu restes concentré, plus tu gagnes." },
  { a: 9.7, b: 12.6, text: "Avec tes pièces, construis ton jardin japonais." },
  { a: 12.8, b: 16.2, text: "Place chaque élément où tu veux." },
  { a: 16.7, b: 19.3, text: "Et le soir… il s'illumine." },
  { a: 19.6, b: 22.9, text: "Cerisiers, temples, pagodes, château…" },
  { a: 23.2, b: 26.3, text: "Tâches, habitudes, classement : tout est là." },
  { a: 26.7, b: 29.8, text: "Kanzen. C'est gratuit. Lien en bio !", hide: true },
]

// Durées réelles de chaque phrase de la voix off (passées dans l'URL : ?d=1.06,1.34,…)
let VOICE: number[] | null = null

function Captions({ t }: { t: number }) {
  const idx = CAPTIONS.findIndex(c => t >= c.a && t < c.b + 0.15)
  const c = CAPTIONS[idx]
  if (!c || c.hide) return null
  const words = c.text.split(" ")
  const per = (VOICE?.[idx] ?? (c.b - c.a)) / words.length
  const k = easeOut(seg(t, c.a, c.a + 0.18))
  return (
    <div className="absolute inset-x-0 top-[150px] z-30 flex justify-center px-8" style={{ transform: `scale(${0.85 + 0.15 * back(k)})`, opacity: k }}>
      <p className="max-w-[460px] text-center text-[34px] font-black leading-[1.15] tracking-tight" style={{ fontFamily: "system-ui, 'Arial Black', sans-serif" }}>
        {words.map((w, i) => {
          const on = t >= c.a + i * per
          const cur = on && t < c.a + (i + 1) * per
          return (
            <span key={i} className="inline-block px-[5px]" style={{
              color: cur ? "#f7b6c8" : "#fff", opacity: on ? 1 : 0.35,
              transform: cur ? "scale(1.12) translateY(-2px)" : "none",
              WebkitTextStroke: "7px #120c19", paintOrder: "stroke fill",
              textShadow: "0 4px 14px rgba(0,0,0,0.55)",
            }}>{w}</span>
          )
        })}
      </p>
    </div>
  )
}

// ── Effets globaux ──────────────────────────────────────────────────────
type Fx = "zoom" | "whip" | "glitch" | "flash" | "spin"
const CUTS: { at: number; fx: Fx[] }[] = [
  { at: 0, fx: ["zoom"] },
  { at: 2.5, fx: ["glitch", "zoom"] },
  { at: 6.5, fx: ["zoom", "flash"] },
  { at: 9.5, fx: ["whip"] },
  { at: 16.6, fx: ["flash"] },
  { at: 19.5, fx: ["zoom", "flash"] },
  { at: 23, fx: ["whip"] },
  { at: 26.5, fx: ["spin", "flash"] },
]
// Secousses (impacts)
const SHAKES: [number, number][] = [[0.02, 10], [0.47, 12], [0.95, 16], [5.2, 14], [6.85, 6], [7.55, 9], [8.25, 16], [16.6, 8], [26.6, 18], [27.5, 12]]

function shake(t: number) {
  let x = 0, y = 0
  for (const [ti, amp] of SHAKES) {
    const d = t - ti
    if (d < 0 || d > 0.45) continue
    const e = amp * Math.exp(-9 * d)
    x += e * Math.sin(d * 95 + ti); y += e * Math.cos(d * 83 + ti * 2)
  }
  return { x, y }
}

function enter(t: number) {
  const cut = [...CUTS].reverse().find(c => t >= c.at)!
  const d = t - cut.at
  let transform = "", filter = ""
  if (cut.fx.includes("zoom")) { const k = easeOut(seg(d, 0, 0.32)); transform += ` scale(${1.4 - 0.4 * k})`; filter += ` blur(${(1 - k) * 8}px)` }
  if (cut.fx.includes("whip")) { const k = easeOut(seg(d, 0, 0.28)); transform += ` translateX(${(1 - k) * 560}px)`; filter += ` blur(${(1 - k) * 14}px)` }
  if (cut.fx.includes("spin")) { const k = easeOut(seg(d, 0, 0.4)); transform += ` rotate(${(1 - k) * -25}deg) scale(${1.6 - 0.6 * k})`; filter += ` blur(${(1 - k) * 10}px)` }
  if (cut.fx.includes("glitch") && d < 0.3) {
    const j = (rnd(Math.floor(d * 60), 3) - 0.5) * 30
    transform += ` translateX(${j}px) skewX(${j * 0.3}deg)`
    filter += ` drop-shadow(${8 * (1 - d / 0.3)}px 0 0 rgba(255,0,90,.85)) drop-shadow(${-8 * (1 - d / 0.3)}px 0 0 rgba(0,230,255,.85))`
  }
  // sortie en filé avant un « whip »
  const next = CUTS.find(c => c.at > t)
  if (next?.fx.includes("whip")) { const k = seg(t, next.at - 0.14, next.at); transform += ` translateX(${-k * k * 560}px)`; filter += ` blur(${k * 14}px)` }
  if (next?.fx.includes("glitch") && next.at - t < 0.25) {
    const d2 = 0.25 - (next.at - t), j = (rnd(Math.floor(t * 60), 5) - 0.5) * 40 * (d2 / 0.25)
    transform += ` translateX(${j}px)`
    filter += ` drop-shadow(${10 * d2 / 0.25}px 0 0 rgba(255,0,90,.85)) drop-shadow(${-10 * d2 / 0.25}px 0 0 rgba(0,230,255,.85))`
  }
  const flash = cut.fx.includes("flash") ? 1 - seg(d, 0, 0.28) : 0
  return { transform, filter, flash }
}

// ── Décor : pétales + particules ────────────────────────────────────────
function Petals({ t, n = 18 }: { t: number; n?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: n }, (_, i) => {
        const speed = 70 + rnd(i, 1) * 90, x0 = rnd(i, 2) * 540, ph = rnd(i, 3) * 960
        const y = ((t * speed + ph) % 1060) - 60, x = x0 + Math.sin(t * (0.8 + rnd(i, 4)) + i) * 30
        const s = 0.6 + rnd(i, 6) * 0.9
        return <span key={i} className="absolute block" style={{ left: x, top: y, width: 11 * s, height: 8 * s, borderRadius: "70% 0 70% 0",
          background: "linear-gradient(135deg,#ffd1e0,#f7a1bd)", opacity: 0.7, transform: `rotate(${t * (60 + rnd(i, 5) * 120) + i * 40}deg)` }} />
      })}
    </div>
  )
}

function CoinBurst({ t, at, cx = 270, cy = 480, n = 26 }: { t: number; at: number; cx?: number; cy?: number; n?: number }) {
  const d = t - at
  if (d < 0 || d > 1.4) return null
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {Array.from({ length: n }, (_, i) => {
        const ang = rnd(i, 7) * Math.PI * 2, sp = 260 + rnd(i, 8) * 320
        const x = cx + Math.cos(ang) * sp * d, y = cy + Math.sin(ang) * sp * d + 420 * d * d
        const r = 9 + rnd(i, 9) * 10
        return <div key={i} className="absolute rounded-full" style={{ left: x - r, top: y - r, width: r * 2, height: r * 2,
          background: "radial-gradient(circle at 35% 30%, #fff3c4, #e8b86b 45%, #a8711f)", boxShadow: "0 0 10px rgba(232,184,107,.7)",
          opacity: 1 - seg(d, 0.8, 1.4), transform: `scaleX(${Math.abs(Math.cos(d * 12 + i))})` }} />
      })}
    </div>
  )
}

// ── Scène 0 : accroche ──────────────────────────────────────────────────
function Hook({ t }: { t: number }) {
  const W = [{ w: "TU", at: 0.02, s: 64 }, { w: "PROCRASTINES", at: 0.47, s: 58 }, { w: "ENCORE ?", at: 0.95, s: 80 }]
  const n = easeOut(seg(t, 1.25, 1.55))
  const mins = Math.round(lerp(251, 372, seg(t, 1.3, 2.2)))
  return (
    <div className="flex h-full flex-col items-center justify-center">
      <div className="absolute inset-0" style={{ background: "radial-gradient(80% 60% at 50% 45%, rgba(214,69,69,0.28), transparent 70%)", opacity: seg(t, 0.9, 1.2) }} />
      {W.map(({ w, at, s }) => {
        const k = seg(t, at, at + 0.16)
        if (k <= 0) return <div key={w} style={{ height: s * 1.05 }} />
        return (
          <div key={w} className="font-black leading-[1.05] text-white" style={{ fontSize: s, fontFamily: "system-ui, 'Arial Black', sans-serif",
            transform: `scale(${3 - 2 * easeOut(k)})`, opacity: k, letterSpacing: "-0.02em",
            color: w === "ENCORE ?" ? "#f7b6c8" : "#fff", WebkitTextStroke: "3px #120c19", paintOrder: "stroke fill" }}>{w}</div>
        )
      })}
      <div className="absolute inset-x-0 top-[640px] mx-auto flex w-[400px] items-center gap-3 rounded-3xl bg-white/12 px-5 py-4 backdrop-blur"
        style={{ opacity: n, transform: `translateY(${(1 - n) * -40}px) rotate(${(1 - n) * -4}deg)` }}>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#d64545]"><Smartphone className="h-6 w-6 text-white" /></div>
        <div className="text-left">
          <div className="text-[13px] font-semibold uppercase tracking-wide text-white/60">Temps d&apos;écran aujourd&apos;hui</div>
          <div className="text-2xl font-black text-white">{Math.floor(mins / 60)} h {String(mins % 60).padStart(2, "0")} 😬</div>
        </div>
      </div>
    </div>
  )
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

// ── Scène 1 : focus ─────────────────────────────────────────────────────
function Focus({ t }: { t: number }) {
  const A = 2.5
  const prog = easeInOut(seg(t, A + 0.3, A + 2.7))
  const left = Math.round(50 * 60 * (1 - prog))
  const time = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`
  const angle = Math.PI * (1 - prog)
  const sx = 60 + 50 * Math.cos(angle), sy = 58 - 50 * Math.sin(angle)
  const done = seg(t, 5.2, 5.45)
  const pulse = 1 + 0.04 * Math.sin(t * 12.566) * (1 - done)
  return (
    <div className="relative h-full">
      <div className="absolute inset-x-0 top-[330px] mx-auto w-[440px]" style={{ transform: `scale(${(1 - 0.25 * easeOut(done)) * pulse})` }}>
        <svg width="440" height="232" viewBox="0 0 120 64" className="absolute inset-x-0 top-0">
          <path d="M10 58 A50 50 0 0 1 110 58" fill="none" strokeDasharray="1.5 4" strokeLinecap="round" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
          <path d="M10 58 A50 50 0 0 1 110 58" fill="none" stroke="#f7b6c8" strokeWidth="1.8" strokeLinecap="round" pathLength={1} strokeDasharray={`${prog} 1`} />
          <circle cx={sx} cy={sy} r="9" fill="#e8b86b" opacity="0.3" /><circle cx={sx} cy={sy} r="4.6" fill="#e8b86b" />
        </svg>
        <div className="relative pt-[110px] text-center">
          <div className="text-[104px] font-bold tabular-nums leading-none text-white" style={display}>{time}</div>
          <div className="mt-3 text-[22px] text-white/75">Travail profond · <span className="font-semibold text-brand">Maths</span></div>
        </div>
      </div>
      <div className="absolute inset-x-0 top-[640px] flex justify-center" style={{ opacity: done, transform: `scale(${0.3 + 0.7 * back(done)})` }}>
        <div className="flex items-center gap-3 rounded-full bg-[#e8b86b] px-9 py-4 text-[46px] font-black text-[#3a2208] shadow-[0_0_60px_rgba(232,184,107,0.6)]">
          <Coins className="h-11 w-11" /> +{coinsFor(50)}
        </div>
      </div>
      <CoinBurst t={t} at={5.2} cy={700} />
    </div>
  )
}

// ── Scène 2 : plus c'est long, plus tu gagnes ───────────────────────────
function Multiplier({ t }: { t: number }) {
  const rows = [{ m: 25, at: 6.85 }, { m: 50, at: 7.55 }, { m: 90, at: 8.25 }]
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 pt-24">
      {rows.map(({ m, at }, i) => {
        const k = seg(t, at, at + 0.18)
        const c = Math.round(coinsFor(m) * easeOut(seg(t, at, at + 0.5)))
        const big = i === 2
        return (
          <div key={m} className={`flex w-[440px] items-center justify-between rounded-3xl border px-7 py-5 ${big ? "border-[#e8b86b] bg-[#e8b86b]/15 shadow-[0_0_50px_rgba(232,184,107,0.35)]" : "border-white/15 bg-white/[0.06]"}`}
            style={{ opacity: k, transform: `scale(${k > 0 ? 2 - easeOut(k) : 2}) rotate(${(1 - k) * (i % 2 ? 6 : -6)}deg)` }}>
            <span className="text-[34px] font-black text-white">{m} min</span>
            <span className={`flex items-center gap-2 font-black text-[#e8b86b] ${big ? "text-[50px]" : "text-[38px]"}`}><Coins className={big ? "h-10 w-10" : "h-8 w-8"} />+{c}{big && " 🔥"}</span>
          </div>
        )
      })}
      <div className="mt-2 rounded-full bg-brand px-6 py-2 text-2xl font-black text-on-brand" style={{ opacity: seg(t, 8.6, 8.8), transform: `scale(${0.5 + 0.5 * back(seg(t, 8.6, 8.85))}) rotate(-4deg)` }}>
        ×2 sur 90 min
      </div>
    </div>
  )
}

// ── Scènes 3–4 : le jardin (jour puis soir) ─────────────────────────────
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
const B0 = 10.0, BSTEP = 0.375

function Garden({ t }: { t: number }) {
  const night = easeOut(seg(t, 16.6, 16.9))
  const items = BUILD.map((b, i) => ({ ...b, i, k: seg(t, B0 + i * BSTEP, B0 + i * BSTEP + 0.3) }))
    .filter(o => o.k > 0)
    .sort((a, b) => { const A = ITEM[a.item], B = ITEM[b.item]; return (a.x + A.w / 2 + a.y + A.d / 2) - (b.x + B.w / 2 + b.y + B.d / 2) || a.x - b.x })
  const spent = BUILD.reduce((s, b, i) => s + (t >= B0 + i * BSTEP ? ITEM[b.item].price : 0), 0)
  const coins = 5400 - spent
  // caméra : on arrive de près, on recule, puis on pousse vers la pagode le soir
  const z1 = 1.5 - 0.5 * easeOut(seg(t, 9.5, 10.6))
  const z2 = 1 + 0.06 * seg(t, 10.6, 16.6)
  const z3 = 1 + 0.35 * easeInOut(seg(t, 16.6, 19.5))
  const zoom = z1 * z2 * (t > 16.6 ? z3 / 1.06 * 1.06 : 1)
  const ox = -90 * easeInOut(seg(t, 16.6, 19.5)), oy = 60 * easeInOut(seg(t, 16.6, 19.5))
  const earth = "#a77b58"
  return (
    <div className="relative h-full">
      <div className="absolute left-1/2 top-[300px] z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/45 px-5 py-2 text-[26px] font-black text-[#e8b86b] backdrop-blur"
        style={{ opacity: seg(t, 9.8, 10) * (1 - seg(t, 16.4, 16.6)) }}>
        <Coins className="h-6 w-6" /> {coins.toLocaleString("fr-FR")}
      </div>
      <svg viewBox="-350 -165 700 510" className="absolute left-[-70px] top-[340px] w-[680px]" style={{ transform: `translate(${ox}px, ${oy}px) scale(${zoom})`, transformOrigin: "50% 45%" }}>
        <defs><filter id="pv-glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="6" /></filter></defs>
        <g style={{ filter: `brightness(${1 - 0.45 * night}) saturate(${1 - 0.2 * night}) hue-rotate(${-12 * night}deg)` }}>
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
            const s = back(o.k), drop = (1 - easeOut(o.k)) * -90
            return (
              <g key={o.i} transform={`translate(${tx} ${ty + drop}) scale(${(o.flip ? -1 : 1) * s} ${s})`} opacity={clamp(o.k * 4)}>
                {ITEM_ART[o.item]?.()}
              </g>
            )
          })}
          {/* petit nuage de poussière à l'atterrissage */}
          {items.map(o => {
            const d = t - (B0 + o.i * BSTEP + 0.2)
            if (d < 0 || d > 0.4) return null
            const it = ITEM[o.item], [tx, ty] = p(o.x + it.w / 2, o.y + it.d / 2)
            return <ellipse key={`d${o.i}`} cx={tx} cy={ty} rx={10 + d * 90} ry={5 + d * 40} fill="none" stroke="#fff" strokeWidth={3 * (1 - d / 0.4)} opacity={1 - d / 0.4} />
          })}
        </g>
        {night > 0 && items.filter(o => GLOWS[o.item]).map(o => {
          const it = ITEM[o.item], [tx, ty] = p(o.x + it.w / 2, o.y + it.d / 2)
          const flick = 0.85 + 0.15 * Math.sin(t * 7 + o.i)
          return (
            <g key={o.i} transform={`translate(${tx} ${ty})${o.flip ? " scale(-1 1)" : ""}`}>
              {GLOWS[o.item].map(([gx, gy, r, c], j) => <circle key={j} cx={gx} cy={gy} r={r * 0.85} fill={c} opacity={0.75 * night * flick} filter="url(#pv-glow)" style={{ mixBlendMode: "screen" }} />)}
            </g>
          )
        })}
      </svg>
      {/* lucioles le soir */}
      {night > 0 && Array.from({ length: 14 }, (_, i) => {
        const x = 60 + rnd(i, 11) * 420 + Math.sin(t * 1.3 + i) * 18, y = 420 + rnd(i, 12) * 380 + Math.cos(t * 1.1 + i * 2) * 14
        return <div key={i} className="absolute h-2 w-2 rounded-full bg-[#fff3b0]" style={{ left: x, top: y, opacity: night * (0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i))), boxShadow: "0 0 12px 4px rgba(255,236,150,.6)" }} />
      })}
    </div>
  )
}

// ── Scène 5 : boutique en coupes rapides ────────────────────────────────
const STOMP = ["cerisier", "torii", "temple", "pagode", "onsen", "chateau"]
function Stomp({ t }: { t: number }) {
  const A = 19.5, step = 3.5 / STOMP.length
  const i = Math.min(STOMP.length - 1, Math.floor((t - A) / step))
  const d = t - (A + i * step)
  const id = STOMP[i], it = ITEM[id]
  const k = easeOut(seg(d, 0, 0.18))
  const bg = ["#3b2350", "#2a2350", "#432040", "#2d2a52", "#3a2338", "#25304a"][i]
  return (
    <div className="relative flex h-full flex-col items-center justify-center pt-28" style={{ background: `radial-gradient(70% 50% at 50% 55%, ${bg}, transparent)` }}>
      <div key={id} style={{ transform: `scale(${1.5 - 0.5 * k}) rotate(${(1 - k) * (i % 2 ? 8 : -8)}deg)`, filter: `blur(${(1 - k) * 6}px)` }}>
        <ItemPreview item={id} className="h-[380px] w-[400px] drop-shadow-[0_30px_40px_rgba(0,0,0,0.5)]" />
      </div>
      <div className="mt-2 text-[44px] font-black text-white" style={display}>{it.name}</div>
      <div className="flex items-center gap-2 text-[34px] font-black text-[#e8b86b]"><Coins className="h-8 w-8" />{it.price}</div>
      <div className="mt-5 flex gap-2">
        {STOMP.map((s, j) => <span key={s} className="h-2 w-8 rounded-full" style={{ background: j <= i ? "#f7b6c8" : "rgba(255,255,255,.2)" }} />)}
      </div>
    </div>
  )
}

// ── Scène 6 : l'app ─────────────────────────────────────────────────────
const FEATS = [
  { icon: CheckSquare, label: "Tâches" }, { icon: Flame, label: "Habitudes" }, { icon: Trophy, label: "Classement" },
  { icon: Calendar, label: "Planning" }, { icon: Target, label: "Objectifs" }, { icon: BookOpen, label: "Journal" },
]
function App({ t }: { t: number }) {
  const A = 23
  return (
    <div className="relative h-full">
      <div className="absolute inset-x-0 top-[300px] mx-auto w-[470px] overflow-hidden rounded-2xl border border-white/15 bg-[#1f1729] shadow-[0_30px_80px_rgba(0,0,0,0.6)]"
        style={{ transform: `rotate(${-3 + 3 * easeOut(seg(t, A, A + 1))}deg)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/landing/dashboard-night.jpg" alt="" className="block w-full" style={{ transform: `scale(${1.05 + 0.12 * seg(t, A, A + 3.5)})`, transformOrigin: "25% 25%" }} />
      </div>
      <div className="absolute inset-x-0 top-[600px] grid grid-cols-3 gap-3 px-7">
        {FEATS.map((f, i) => {
          const k = seg(t, A + 0.4 + i * 0.25, A + 0.55 + i * 0.25)
          return (
            <div key={f.label} className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#2a1f36] px-2 py-3 text-[18px] font-bold text-white"
              style={{ opacity: k, transform: `scale(${k > 0 ? 1.8 - 0.8 * easeOut(k) : 0})` }}>
              <f.icon className="h-5 w-5 text-brand" /> {f.label}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Scène 7 : appel à l'action ──────────────────────────────────────────
function Cta({ t }: { t: number }) {
  const A = 26.5
  const a = easeOut(seg(t, A, A + 0.3)), g = seg(t, 27.5, 27.65), b = easeOut(seg(t, 28.2, 28.5))
  const bounce = Math.abs(Math.sin((t - 28.2) * 6)) * 14 * seg(t, 28.5, 28.7)
  return (
    <div className="flex h-full flex-col items-center justify-center px-10 pb-16 text-center">
      <div style={{ transform: `scale(${0.3 + 0.7 * back(a)})` }}><LogoMark size={150} className="drop-shadow-[0_20px_70px_rgba(247,182,200,0.6)]" /></div>
      <h2 className="mt-5 text-[76px] font-black leading-none text-white" style={{ ...display, opacity: a }}>Kanzen</h2>
      <div className="mt-6 rounded-xl border-4 border-[#e8b86b] px-6 py-1 text-[48px] font-black uppercase tracking-wide text-[#e8b86b]"
        style={{ opacity: g, transform: `scale(${g > 0 ? 2.4 - 1.4 * easeOut(g) : 0}) rotate(-6deg)` }}>Gratuit</div>
      <div className="mt-10 flex flex-col items-center" style={{ opacity: b, transform: `translateY(${(1 - b) * 40}px)` }}>
        <ArrowUp className="h-12 w-12 text-brand" style={{ transform: `translateY(${-bounce}px)` }} strokeWidth={3} />
        <div className="mt-2 rounded-2xl bg-brand px-9 py-4 text-[34px] font-black text-on-brand shadow-[0_20px_60px_rgba(247,182,200,0.45)]"
          style={{ transform: `scale(${1 + 0.05 * Math.sin((t - 28.5) * 12.566) * seg(t, 28.5, 28.7)})` }}>
          Lien en bio
        </div>
      </div>
    </div>
  )
}

const SCENES: { a: number; b: number; C: (p: { t: number }) => React.ReactNode }[] = [
  { a: 0, b: 2.5, C: Hook },
  { a: 2.5, b: 6.5, C: Focus },
  { a: 6.5, b: 9.5, C: Multiplier },
  { a: 9.5, b: 19.5, C: Garden },
  { a: 19.5, b: 23, C: Stomp },
  { a: 23, b: 26.5, C: App },
  { a: 26.5, b: DURATION + 1, C: Cta },
]

export default function PromoVideo() {
  const [t, setT] = useState(0)
  useEffect(() => {
    document.documentElement.dataset.theme = "night"
    const d = new URLSearchParams(location.search).get("d")
    if (d) VOICE = d.split(",").map(Number)
    const w = window as unknown as { __setT: (x: number) => Promise<void>; __ready: boolean }
    w.__setT = (x: number) => new Promise(res => { flushSync(() => setT(x)); requestAnimationFrame(() => requestAnimationFrame(() => res())) })
    w.__ready = true
  }, [])
  const S = SCENES.find(s => t >= s.a && t < s.b) ?? SCENES[SCENES.length - 1]
  const fx = enter(t), sh = shake(t)
  const beat = Math.exp(-8 * ((t % 0.5)))  // léger « pompage » sur chaque temps
  return (
    <div className="fixed left-0 top-0 h-[960px] w-[540px] overflow-hidden bg-[#120c19]">
      <div className="absolute inset-0" style={{ background: `radial-gradient(120% 70% at 50% 30%, #3b2350 0%, #1f1729 55%, #120c19 100%)`, transform: `scale(${1 + 0.015 * beat})` }} />
      <Petals t={t} />
      <div className="absolute inset-0" style={{ transform: `translate(${sh.x}px, ${sh.y}px)${fx.transform}`, filter: fx.filter || undefined }}>
        <S.C t={t} />
      </div>
      <Captions t={t} />
      {/* vignette */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(90% 70% at 50% 50%, transparent 60%, rgba(0,0,0,0.55) 100%)" }} />
      {fx.flash > 0 && <div className="pointer-events-none absolute inset-0 bg-white" style={{ opacity: fx.flash * 0.9 }} />}
    </div>
  )
}
