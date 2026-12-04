// Dessins isométriques du jardin (sols et éléments), en SVG pur.
// Repère d'un élément : l'origine est le centre de son emprise au sol ;
// x et y sont en cases (de -w/2 à +w/2), z en pixels vers le haut.

import type { ReactNode } from "react"

export const TW = 64, TH = 32

export function p(x: number, y: number, z = 0): [number, number] {
  return [(x - y) * (TW / 2), (x + y) * (TH / 2) - z]
}
const pts = (a: [number, number][]) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c: number) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt))
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

/** Pavé droit : [x0, x0+w] × [y0, y0+d], de z0 à z0+h */
function Box({ x, y, w, d, z = 0, h, c, top }: { x: number; y: number; w: number; d: number; z?: number; h: number; c: string; top?: string }) {
  const t = z + h
  return (
    <g>
      <polygon points={pts([p(x, y + d, t), p(x + w, y + d, t), p(x + w, y + d, z), p(x, y + d, z)])} fill={c} />
      <polygon points={pts([p(x + w, y, t), p(x + w, y + d, t), p(x + w, y + d, z), p(x + w, y, z)])} fill={shade(c, -0.22)} />
      <polygon points={pts([p(x, y, t), p(x + w, y, t), p(x + w, y + d, t), p(x, y + d, t)])} fill={top ?? shade(c, 0.18)} />
    </g>
  )
}

/** Toit à quatre pans, avec des avancées */
function Roof({ x, y, w, d, z, h, c, o = 0.12 }: { x: number; y: number; w: number; d: number; z: number; h: number; c: string; o?: number }) {
  const X = x - o, Y = y - o, W = w + 2 * o, D = d + 2 * o
  let r1: [number, number], r2: [number, number]
  if (W >= D) { r1 = p(X + D / 2, Y + D / 2, z + h); r2 = p(X + W - D / 2, Y + D / 2, z + h) }
  else { r1 = p(X + W / 2, Y + W / 2, z + h); r2 = p(X + W / 2, Y + D - W / 2, z + h) }
  const a = p(X, Y, z), b = p(X + W, Y, z), cc = p(X + W, Y + D, z), dd = p(X, Y + D, z)
  const ridgeX = W >= D
  return (
    <g>
      <polygon points={pts(ridgeX ? [a, b, r2, r1] : [a, b, r1])} fill={shade(c, 0.1)} />
      <polygon points={pts(ridgeX ? [a, dd, r1] : [a, dd, r2, r1])} fill={shade(c, 0.05)} />
      <polygon points={pts(ridgeX ? [dd, cc, r2, r1] : [dd, cc, r2])} fill={c} />
      <polygon points={pts(ridgeX ? [b, cc, r2] : [b, cc, r2, r1])} fill={shade(c, -0.25)} />
      <polyline points={pts([dd, cc, b])} fill="none" stroke={shade(c, -0.45)} strokeWidth="1.2" />
      <line x1={r1[0]} y1={r1[1]} x2={r2[0]} y2={r2[1]} stroke={shade(c, -0.4)} strokeWidth="2" strokeLinecap="round" />
    </g>
  )
}

function Shadow({ rx = 22, ry = 9, y = 0 }: { rx?: number; ry?: number; y?: number }) {
  return <ellipse cx={0} cy={y} rx={rx} ry={ry} fill="rgba(20,30,10,0.18)" />
}

function Trunk({ h, w = 4, c = "#7a5233", x = 0 }: { h: number; w?: number; c?: string; x?: number }) {
  return <path d={`M${x - w / 2} 0 L${x - w / 2 + 1} ${-h} L${x + w / 2 - 1} ${-h} L${x + w / 2} 0 Z`} fill={c} />
}

function Cluster({ y, r, colors, spots }: { y: number; r: number; colors: string[]; spots: [number, number, number][] }) {
  return (
    <g>
      {spots.map(([dx, dy, k], i) => (
        <circle key={i} cx={dx * r} cy={y + dy * r} r={r * k} fill={colors[i % colors.length]} />
      ))}
      <circle cx={-r * 0.35} cy={y - r * 0.45} r={r * 0.35} fill="#fff" opacity="0.18" />
    </g>
  )
}

const TREE_SPOTS: [number, number, number][] = [[-0.55, 0.15, 0.6], [0.55, 0.2, 0.6], [0, -0.35, 0.68], [-0.25, 0.35, 0.55], [0.3, -0.05, 0.62], [0, 0.1, 0.6]]

// ─── Sols ─────────────────────────────────────────────────────────────────────

export const GROUND_COLOR: Record<string, string> = {
  herbe: "#93cc6e", fleurs: "#93cc6e", mousse: "#6ea95a", sable: "#efe2c4", chemin: "#93cc6e",
  paves: "#cdc4b6", eau: "#71c4e2", koi: "#71c4e2",
}

export function GroundTile({ x, y, kind }: { x: number; y: number; kind: string }) {
  const c = GROUND_COLOR[kind] ?? GROUND_COLOR.herbe
  const at = (u: number, v: number, z = 0) => p(x + u, y + v, z)
  const corners = pts([at(0, 0), at(1, 0), at(1, 1), at(0, 1)])
  const [cx, cy] = at(0.5, 0.5)
  const odd = (x + y) % 2 === 0
  return (
    <g>
      <polygon points={corners} fill={odd ? c : shade(c, -0.035)} />
      {kind === "herbe" && <path d={`M${cx - 8} ${cy + 2} l1.5 -4 l1.5 4 M${cx + 6} ${cy - 3} l1.5 -4 l1.5 4`} stroke={shade(c, -0.2)} strokeWidth="1" fill="none" />}
      {kind === "fleurs" && [[-10, 1, "#fff"], [6, -4, "#f6c445"], [2, 5, "#f08db0"], [-3, -5, "#fff"], [11, 3, "#b98be8"]].map(([dx, dy, f], i) =>
        <circle key={i} cx={cx + (dx as number)} cy={cy + (dy as number)} r="1.8" fill={f as string} />)}
      {kind === "mousse" && [[-9, 0, 4], [5, -3, 5], [3, 5, 3.5]].map(([dx, dy, r], i) =>
        <ellipse key={i} cx={cx + dx} cy={cy + dy} rx={r * 1.6} ry={r * 0.8} fill={shade(c, -0.12)} />)}
      {kind === "sable" && [0.25, 0.5, 0.75].map(v => {
        const [a1, b1] = at(0.08, v), [a2, b2] = at(0.92, v)
        return <line key={v} x1={a1} y1={b1} x2={a2} y2={b2} stroke={shade(c, -0.12)} strokeWidth="1" />
      })}
      {kind === "chemin" && [[-9, -2], [1, 2], [10, -1]].map(([dx, dy], i) => (
        <g key={i}><ellipse cx={cx + dx} cy={cy + dy + 1} rx="6.5" ry="3.2" fill="#7d7a86" /><ellipse cx={cx + dx} cy={cy + dy} rx="6.5" ry="3.2" fill="#b4b0bd" /></g>
      ))}
      {kind === "paves" && <g stroke={shade(c, -0.15)} strokeWidth="0.8">
        {[0.33, 0.66].map(v => { const [a1, b1] = at(0, v), [a2, b2] = at(1, v); return <line key={`a${v}`} x1={a1} y1={b1} x2={a2} y2={b2} /> })}
        {[0.33, 0.66].map(u => { const [a1, b1] = at(u, 0), [a2, b2] = at(u, 1); return <line key={`b${u}`} x1={a1} y1={b1} x2={a2} y2={b2} /> })}
      </g>}
      {(kind === "eau" || kind === "koi") && <>
        <polygon points={corners} fill={c} />
        <path d={`M${cx - 10} ${cy - 1} q5 -2 10 0 t10 0`} stroke="#c9eefa" strokeWidth="1.2" fill="none" opacity="0.8">
          <animate attributeName="opacity" values="0.3;0.9;0.3" dur="4s" repeatCount="indefinite" />
        </path>
      </>}
      {kind === "koi" && <g>
        <g><animateTransform attributeName="transform" type="rotate" from={`0 ${cx} ${cy}`} to={`360 ${cx} ${cy}`} dur="14s" repeatCount="indefinite" />
          <ellipse cx={cx + 8} cy={cy} rx="4" ry="1.8" fill="#f08a3c" /><ellipse cx={cx + 9} cy={cy} rx="1.3" ry="1" fill="#fff" />
        </g>
        <g><animateTransform attributeName="transform" type="rotate" from={`180 ${cx} ${cy}`} to={`-180 ${cx} ${cy}`} dur="18s" repeatCount="indefinite" />
          <ellipse cx={cx + 6} cy={cy} rx="3.5" ry="1.6" fill="#fff" /><ellipse cx={cx + 5} cy={cy} rx="1.2" ry="0.9" fill="#e2463a" />
        </g>
      </g>}
    </g>
  )
}

// ─── Éléments ─────────────────────────────────────────────────────────────────

const WOOD = "#8a5a36", DARK_WOOD = "#5c3a24", RED = "#d23b2c", STONE = "#a7a3b0", ROOF = "#4a5165", PLASTER = "#f4ecdc"

function Lantern({ h = 1 }: { h?: number }) {
  return (
    <g>
      <Shadow rx={12} ry={5} />
      <Box x={-0.16} y={-0.16} w={0.32} d={0.32} h={5} c={STONE} />
      <Box x={-0.06} y={-0.06} w={0.12} d={0.12} z={5} h={16 * h} c={STONE} />
      <Box x={-0.14} y={-0.14} w={0.28} d={0.28} z={5 + 16 * h} h={10} c={STONE} />
      <polygon points={pts([p(-0.06, 0.14, 7 + 16 * h), p(0.06, 0.14, 7 + 16 * h), p(0.06, 0.14, 13 + 16 * h), p(-0.06, 0.14, 13 + 16 * h)])} fill="#ffd47a" />
      <Roof x={-0.16} y={-0.16} w={0.32} d={0.32} z={15 + 16 * h} h={9} c={shade(STONE, -0.08)} o={0.1} />
      <circle cx={0} cy={-(26 + 16 * h)} r={2.5} fill={shade(STONE, -0.1)} />
    </g>
  )
}

function Building({ w, d, h, wall, roof, z = 0, roofH = 18, children }: { w: number; d: number; h: number; wall: string; roof: string; z?: number; roofH?: number; children?: ReactNode }) {
  return (
    <g>
      <Box x={-w / 2} y={-d / 2} w={w} d={d} z={z} h={h} c={wall} />
      {children}
      <Roof x={-w / 2} y={-d / 2} w={w} d={d} z={z + h} h={roofH} c={roof} />
    </g>
  )
}

/** Panneau posé sur la face avant gauche (y = +d/2) : u de -w/2 à w/2, hauteur z1→z2 */
function FrontPanel({ d, u1, u2, z1, z2, c, opacity = 1 }: { d: number; u1: number; u2: number; z1: number; z2: number; c: string; opacity?: number }) {
  return <polygon points={pts([p(u1, d / 2, z2), p(u2, d / 2, z2), p(u2, d / 2, z1), p(u1, d / 2, z1)])} fill={c} opacity={opacity} />
}
function SidePanel({ w, v1, v2, z1, z2, c, opacity = 1 }: { w: number; v1: number; v2: number; z1: number; z2: number; c: string; opacity?: number }) {
  return <polygon points={pts([p(w / 2, v1, z2), p(w / 2, v2, z2), p(w / 2, v2, z1), p(w / 2, v1, z1)])} fill={c} opacity={opacity} />
}

export const ITEM_ART: Record<string, () => ReactNode> = {
  rocher: () => (
    <g>
      <Shadow rx={18} ry={7} />
      <path d="M-16 2 Q-17 -10 -6 -15 Q6 -19 14 -9 Q18 -2 15 3 Q0 9 -16 2 Z" fill="#9b98a6" />
      <path d="M-16 2 Q0 9 15 3 Q14 -2 8 -1 Q-2 3 -16 2 Z" fill="#7d7a88" />
      <path d="M-8 -12 Q0 -16 7 -12" stroke="#c9c6d2" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M8 6 Q10 -2 17 0 Q21 4 18 7 Q13 9 8 6 Z" fill="#8a8796" />
      <ellipse cx={-9} cy={-3} rx={5} ry={2} fill="#7dae5b" opacity="0.7" />
    </g>
  ),
  azalee: () => (
    <g>
      <Shadow rx={20} ry={7} />
      {[[-10, -4], [9, -3], [0, 3], [0, -9]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={9} fill={i % 2 ? "#4f8f3f" : "#5c9e48"} />
          {[[-3, -3], [3, -1], [0, 3], [-4, 2], [4, -5]].map(([a, b], j) => <circle key={j} cx={x + a} cy={y + b} r={1.9} fill={j % 2 ? "#f06ba6" : "#ff9cc6"} />)}
        </g>
      ))}
    </g>
  ),
  bambou: () => (
    <g>
      <Shadow rx={16} ry={6} />
      {[[-9, 62, 2], [-3, 72, 4], [3, 56, 0], [8, 66, 3], [-6, 50, 6]].map(([x, h, y], i) => (
        <g key={i}>
          <line x1={x} y1={y} x2={x + (i % 2 ? 2 : -2)} y2={y - h} stroke={i % 2 ? "#6fa846" : "#82b955"} strokeWidth="3" strokeLinecap="round" />
          {[0.3, 0.55, 0.8].map(k => <line key={k} x1={x - 2} y1={y - h * k} x2={x + 2} y2={y - h * k} stroke="#4d7f31" strokeWidth="1" />)}
          <ellipse cx={x + 6} cy={y - h + 4} rx={7} ry={2.2} fill="#6aa843" transform={`rotate(-25 ${x + 6} ${y - h + 4})`} />
          <ellipse cx={x - 5} cy={y - h + 10} rx={6} ry={2} fill="#7cb951" transform={`rotate(25 ${x - 5} ${y - h + 10})`} />
        </g>
      ))}
    </g>
  ),
  bonsai: () => (
    <g>
      <Shadow rx={14} ry={5} />
      <Box x={-0.2} y={-0.14} w={0.4} d={0.28} h={7} c="#3f5b8a" />
      <path d="M0 -7 C -6 -14 6 -18 -2 -26 C -6 -30 2 -33 4 -36" stroke="#6b4a30" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx={-8} cy={-22} rx={9} ry={4.5} fill="#3d7a3f" />
      <ellipse cx={7} cy={-30} rx={10} ry={5} fill="#468a46" />
      <ellipse cx={-1} cy={-39} rx={8} ry={4} fill="#52985a" />
    </g>
  ),
  pin: () => (
    <g>
      <Shadow rx={20} ry={8} />
      <path d="M0 0 C -3 -14 4 -24 -1 -40 C -2 -46 3 -50 2 -56" stroke="#6b4a30" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M-1 -28 L-14 -32 M1 -40 L13 -44" stroke="#6b4a30" strokeWidth="3" strokeLinecap="round" />
      {[[-15, -33, 13], [14, -45, 12], [-2, -58, 12], [2, -42, 9]].map(([x, y, r], i) => (
        <g key={i}><ellipse cx={x} cy={y + 2} rx={r} ry={r * 0.45} fill="#24563a" /><ellipse cx={x} cy={y} rx={r} ry={r * 0.45} fill={i % 2 ? "#2f6d48" : "#377a50"} /></g>
      ))}
    </g>
  ),
  erable: () => (
    <g>
      <Shadow rx={22} ry={9} />
      <Trunk h={26} w={5} />
      <Cluster y={-38} r={18} colors={["#c7352a", "#e0562e", "#d9442b", "#f07a3a", "#b92e28", "#e86a33"]} spots={TREE_SPOTS} />
    </g>
  ),
  cerisier: () => (
    <g>
      <Shadow rx={22} ry={9} />
      <Trunk h={26} w={5} c="#6e4a3a" />
      <Cluster y={-38} r={18} colors={["#f4a6c0", "#f8c5d6", "#ec8fb0", "#fbd3e0", "#f29bb9", "#f7b8cc"]} spots={TREE_SPOTS} />
    </g>
  ),
  "grand-cerisier": () => (
    <g>
      <Shadow rx={44} ry={18} />
      <path d="M-5 0 L-3 -40 L-18 -58 M-3 -40 L14 -62 M-1 -30 L3 -10" stroke="#6e4a3a" strokeWidth="9" fill="none" strokeLinecap="round" />
      <Cluster y={-74} r={34} colors={["#f4a6c0", "#f8c5d6", "#ec8fb0", "#fbd3e0", "#f29bb9", "#f7b8cc"]}
        spots={[[-0.7, 0.2, 0.55], [0.7, 0.25, 0.55], [0, -0.4, 0.62], [-0.4, -0.2, 0.55], [0.4, -0.15, 0.58], [-0.3, 0.45, 0.5], [0.35, 0.45, 0.5], [0, 0.1, 0.6]]} />
      {[[-30, -20], [24, -10], [6, -30]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={2.5} ry={1.6} fill="#f6b3c9">
          <animate attributeName="cy" values={`${y};${y + 26}`} dur={`${5 + i}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;0" dur={`${5 + i}s`} repeatCount="indefinite" />
        </ellipse>
      ))}
    </g>
  ),
  banc: () => (
    <g>
      <Shadow rx={18} ry={6} />
      {[-0.3, 0.3].map(u => <Box key={u} x={u - 0.03} y={-0.12} w={0.06} d={0.24} h={7} c={DARK_WOOD} />)}
      <Box x={-0.38} y={-0.14} w={0.76} d={0.28} z={7} h={3} c={WOOD} />
    </g>
  ),
  tsukubai: () => (
    <g>
      <Shadow rx={16} ry={6} />
      <ellipse cx={0} cy={0} rx={14} ry={7} fill="#8a8696" />
      <rect x={-14} y={-9} width={28} height={9} fill="#8a8696" />
      <ellipse cx={0} cy={-9} rx={14} ry={7} fill="#b2aebb" />
      <ellipse cx={0} cy={-9} rx={9} ry={4.5} fill="#6ab8d6" />
      <line x1={22} y1={-24} x2={6} y2={-14} stroke="#a9c46a" strokeWidth="3" strokeLinecap="round" />
      <line x1={22} y1={-24} x2={22} y2={-4} stroke="#8aa752" strokeWidth="3" />
      <circle cx={4} cy={-11} r={1.2} fill="#c9eefa"><animate attributeName="cy" values="-13;-9" dur="1.2s" repeatCount="indefinite" /></circle>
    </g>
  ),
  lanterne: () => <Lantern />,
  jizo: () => (
    <g>
      <Shadow rx={11} ry={4} />
      <Box x={-0.12} y={-0.12} w={0.24} d={0.24} h={4} c={STONE} />
      <path d="M-7 -4 Q-8 -20 0 -22 Q8 -20 7 -4 Z" fill="#b4b0bd" />
      <circle cx={0} cy={-26} r={6} fill="#bdb9c6" />
      <path d="M-6 -19 L6 -19 L0 -10 Z" fill={RED} />
      <path d="M-2 -26 Q0 -24.5 2 -26" stroke="#6d6a78" strokeWidth="0.8" fill="none" />
    </g>
  ),
  lampions: () => (
    <g>
      <Shadow rx={20} ry={6} />
      {[-0.38, 0.38].map(u => { const [x, y] = p(u, 0); return <line key={u} x1={x} y1={y} x2={x} y2={y - 46} stroke={DARK_WOOD} strokeWidth="3" /> })}
      {(() => { const [x1, y1] = p(-0.38, 0, 46), [x2, y2] = p(0.38, 0, 46); return <path d={`M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 8} ${x2} ${y2}`} stroke="#3b2a20" strokeWidth="1" fill="none" /> })()}
      {[0.2, 0.4, 0.6, 0.8].map((t, i) => {
        const [x1, y1] = p(-0.38, 0, 46), [x2, y2] = p(0.38, 0, 46)
        const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + 8 * 4 * t * (1 - t)
        return <g key={t}><line x1={x} y1={y} x2={x} y2={y + 3} stroke="#3b2a20" strokeWidth="0.8" /><ellipse cx={x} cy={y + 8} rx={4} ry={5.5} fill={i % 2 ? "#f4ecdc" : RED} /><line x1={x - 3} y1={y + 8} x2={x + 3} y2={y + 8} stroke="rgba(0,0,0,.2)" strokeWidth="0.6" /></g>
      })}
    </g>
  ),
  pont: () => {
    const N = 10, rail: [number, number][] = [], railB: [number, number][] = [], deckA: [number, number][] = [], deckB: [number, number][] = []
    for (let i = 0; i <= N; i++) {
      const t = i / N, u = -0.5 + t, z = 3 + 15 * Math.sin(Math.PI * t)
      deckA.push(p(u, -0.2, z)); deckB.push(p(u, 0.2, z)); rail.push(p(u, 0.2, z + 8)); railB.push(p(u, -0.2, z + 8))
    }
    return (
      <g>
        <polygon points={pts([...deckA, ...[...deckB].reverse()])} fill="#b8432f" />
        <polyline points={pts(deckB)} fill="none" stroke="#8e2f21" strokeWidth="2.5" />
        <polyline points={pts(railB)} fill="none" stroke={RED} strokeWidth="2" />
        {deckA.map((a, i) => i % 2 === 0 && <line key={`a${i}`} x1={a[0]} y1={a[1]} x2={railB[i][0]} y2={railB[i][1]} stroke={RED} strokeWidth="1.6" />)}
        {deckB.map((a, i) => i % 2 === 0 && <line key={`b${i}`} x1={a[0]} y1={a[1]} x2={rail[i][0]} y2={rail[i][1]} stroke={RED} strokeWidth="2" />)}
        <polyline points={pts(rail)} fill="none" stroke={RED} strokeWidth="2.5" />
      </g>
    )
  },
  torii: () => {
    const [ax, ay] = p(-0.36, 0), [bx, by] = p(0.36, 0)
    const H = 58
    return (
      <g>
        <Shadow rx={26} ry={8} />
        {[[ax, ay], [bx, by]].map(([x, y], i) => <g key={i}><rect x={x - 3} y={y - H} width={6} height={H} fill={i ? "#b02e22" : RED} /><rect x={x - 4} y={y - 4} width={8} height={4} fill="#2b2b33" /></g>)}
        <line x1={ax - 6} y1={ay - H + 14} x2={bx + 6} y2={by - H + 14} stroke={RED} strokeWidth="4" />
        <path d={`M${ax - 14} ${ay - H + 2} Q${(ax + bx) / 2} ${(ay + by) / 2 - H + 6} ${bx + 14} ${by - H - 8}`} stroke="#2b2b33" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d={`M${ax - 11} ${ay - H + 7} L${bx + 11} ${by - H - 3}`} stroke={RED} strokeWidth="3.5" />
      </g>
    )
  },
  pavillon: () => (
    <g>
      <Shadow rx={46} ry={18} />
      <Box x={-0.75} y={-0.75} w={1.5} d={1.5} h={6} c="#9b8f80" />
      <Box x={-0.55} y={-0.55} w={1.1} d={1.1} z={6} h={26} c={PLASTER} />
      {[-0.3, 0.05, 0.4].map(u => <FrontPanel key={u} d={1.1} u1={u - 0.12} u2={u + 0.1} z1={10} z2={28} c="#e7dcc3" />)}
      {[-0.55, -0.2, 0.15, 0.55].map(u => <FrontPanel key={`f${u}`} d={1.1} u1={u - 0.02} u2={u + 0.02} z1={6} z2={32} c={DARK_WOOD} />)}
      {[-0.55, -0.2, 0.15, 0.55].map(v => <SidePanel key={`s${v}`} w={1.1} v1={v - 0.02} v2={v + 0.02} z1={6} z2={32} c={shade(DARK_WOOD, -0.2)} />)}
      <SidePanel w={1.1} v1={-0.15} v2={0.12} z1={6} z2={24} c="#5b4636" />
      <Roof x={-0.6} y={-0.6} w={1.2} d={1.2} z={32} h={30} c="#5a6a58" o={0.22} />
    </g>
  ),
  puits: () => (
    <g>
      <Shadow rx={18} ry={7} />
      <ellipse cx={0} cy={0} rx={15} ry={7.5} fill="#8a8696" />
      <rect x={-15} y={-12} width={30} height={12} fill="#9a96a5" />
      <path d="M-15 -6 H15 M-8 -12 V0 M5 -12 V0" stroke="#7f7b8b" strokeWidth="0.8" />
      <ellipse cx={0} cy={-12} rx={15} ry={7.5} fill="#b2aebb" />
      <ellipse cx={0} cy={-12} rx={10} ry={5} fill="#2c4b5c" />
      {[-14, 14].map(x => <line key={x} x1={x} y1={-10} x2={x} y2={-40} stroke={DARK_WOOD} strokeWidth="2.5" />)}
      <line x1={-14} y1={-34} x2={14} y2={-34} stroke={DARK_WOOD} strokeWidth="2" />
      <line x1={2} y1={-34} x2={2} y2={-22} stroke="#3b2a20" strokeWidth="0.8" />
      <rect x={-1} y={-23} width={6} height={5} fill={WOOD} />
      <path d="M-22 -38 L0 -50 L22 -38 L18 -36 L0 -46 L-18 -36 Z" fill={ROOF} />
    </g>
  ),
  maison: () => (
    <g>
      <Shadow rx={30} ry={12} />
      <Building w={0.78} d={0.78} h={34} wall={DARK_WOOD} roof={ROOF} roofH={16}>
        <FrontPanel d={0.78} u1={-0.39} u2={0.39} z1={22} z2={34} c={PLASTER} />
        <SidePanel w={0.78} v1={-0.39} v2={0.39} z1={22} z2={34} c={shade(PLASTER, -0.12)} />
        {[-0.28, -0.16, -0.04, 0.08, 0.2, 0.32].map(u => <FrontPanel key={u} d={0.78} u1={u - 0.015} u2={u + 0.015} z1={3} z2={20} c="#3a2618" />)}
        <SidePanel w={0.78} v1={-0.12} v2={0.15} z1={0} z2={16} c="#2a3d66" />
        <Roof x={-0.39} y={-0.39} w={0.78} d={0.78} z={20} h={4} c={ROOF} o={0.08} />
      </Building>
    </g>
  ),
  echoppe: () => (
    <g>
      <Shadow rx={30} ry={12} />
      <Building w={0.78} d={0.78} h={30} wall="#a8442f" roof="#3e4458" roofH={14}>
        <FrontPanel d={0.78} u1={-0.3} u2={0.3} z1={6} z2={20} c="#3a2618" />
        <FrontPanel d={0.78} u1={-0.32} u2={0.32} z1={8} z2={12} c={WOOD} />
        {[-0.24, -0.08, 0.08, 0.24].map(u => <FrontPanel key={u} d={0.78} u1={u - 0.07} u2={u + 0.07} z1={14} z2={22} c={u < 0 ? "#f4ecdc" : "#c93a2c"} />)}
        <SidePanel w={0.78} v1={-0.3} v2={0.3} z1={23} z2={29} c="#f4ecdc" />
      </Building>
      {[-0.42, 0.42].map(u => { const [x, y] = p(u, 0.42, 26); return <g key={u}><line x1={x} y1={y - 4} x2={x} y2={y} stroke="#3b2a20" strokeWidth="0.8" /><ellipse cx={x} cy={y + 5} rx={4} ry={5.5} fill={RED} /></g> })}
      {(() => { const [x, y] = p(0.1, 0.12, 50); return <g><path d={`M${x - 3} ${y} q2 -5 0 -9 M${x + 3} ${y} q2 -5 0 -9`} stroke="#fff" strokeWidth="1.5" fill="none" opacity="0.6"><animate attributeName="opacity" values="0;0.7;0" dur="3s" repeatCount="indefinite" /></path></g> })()}
    </g>
  ),
  onsen: () => (
    <g>
      <Shadow rx={56} ry={22} />
      <Box x={-0.85} y={-0.85} w={1.7} d={1.7} h={4} c="#8f8b9a" />
      <polygon points={pts([p(-0.6, -0.6, 4), p(0.6, -0.6, 4), p(0.6, 0.6, 4), p(-0.6, 0.6, 4)])} fill="#78c7d9" />
      <polygon points={pts([p(-0.6, -0.6, 4), p(0.6, -0.6, 4), p(0.6, -0.5, 4), p(-0.5, -0.5, 4), p(-0.5, 0.6, 4), p(-0.6, 0.6, 4)])} fill="#5aa8bd" />
      {[[-0.7, -0.2], [-0.7, 0.3], [0.65, -0.68], [0.1, -0.72], [-0.3, 0.7], [0.4, 0.7], [0.72, 0.2]].map(([u, v], i) => { const [x, y] = p(u, v, 4); return <ellipse key={i} cx={x} cy={y} rx={7} ry={4} fill={i % 2 ? "#a19dad" : "#b6b2c0"} /> })}
      {[[-0.15, 0.05], [0.25, -0.2], [0.1, 0.3]].map(([u, v], i) => { const [x, y] = p(u, v, 6); return (
        <path key={i} d={`M${x} ${y} q-5 -8 0 -16 q5 -8 0 -16`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5">
          <animate attributeName="opacity" values="0;0.55;0" dur={`${3 + i}s`} repeatCount="indefinite" />
          <animateTransform attributeName="transform" type="translate" values="0 4;0 -6" dur={`${3 + i}s`} repeatCount="indefinite" />
        </path>) })}
      {[-0.8, -0.4, 0, 0.4, 0.8].map(u => { const [x, y] = p(u, -0.85, 4); return <rect key={u} x={x - 1.5} y={y - 22} width={3} height={22} fill={WOOD} /> })}
      {(() => { const [x1, y1] = p(-0.85, -0.85, 22), [x2, y2] = p(0.85, -0.85, 22); return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={DARK_WOOD} strokeWidth="3" /> })()}
    </g>
  ),
  temple: () => (
    <g>
      <Shadow rx={58} ry={24} />
      <Box x={-0.85} y={-0.85} w={1.7} d={1.7} h={8} c="#a49e98" />
      <Box x={-0.6} y={-0.55} w={1.2} d={1.1} z={8} h={30} c="#e9dfc9" />
      {[-0.55, -0.25, 0.05, 0.35, 0.6].map(u => <polygon key={u} points={pts([p(u - 0.025, 0.55, 38), p(u + 0.025, 0.55, 38), p(u + 0.025, 0.55, 8), p(u - 0.025, 0.55, 8)])} fill={RED} />)}
      {[-0.5, -0.2, 0.1, 0.4].map(v => <polygon key={v} points={pts([p(0.6, v - 0.025, 38), p(0.6, v + 0.025, 38), p(0.6, v + 0.025, 8), p(0.6, v - 0.025, 8)])} fill="#a72e22" />)}
      <FrontPanel d={1.1} u1={-0.15} u2={0.2} z1={8} z2={28} c="#6b3a26" />
      <Roof x={-0.6} y={-0.55} w={1.2} d={1.1} z={38} h={36} c="#3b4252" o={0.28} />
      {(() => { const a = p(-0.06, 0, 74), b = p(0.06, 0, 74); return <><circle cx={a[0] - 14} cy={a[1] + 6} r={3} fill="#e8b86b" /><circle cx={b[0] + 14} cy={b[1] - 6} r={3} fill="#e8b86b" /></> })()}
    </g>
  ),
  pagode: () => {
    const tiers = [0, 1, 2, 3, 4]
    return (
      <g>
        <Shadow rx={46} ry={18} />
        <Box x={-0.6} y={-0.6} w={1.2} d={1.2} h={6} c="#a49e98" />
        {tiers.map(i => {
          const s = 0.42 - i * 0.05, z = 6 + i * 26
          return (
            <g key={i}>
              <Box x={-s} y={-s} w={2 * s} d={2 * s} z={z} h={16} c={i % 2 ? "#c9402f" : RED} />
              <FrontPanel d={2 * s} u1={-s * 0.4} u2={s * 0.4} z1={z + 2} z2={z + 12} c="#f4ecdc" />
              <Roof x={-s} y={-s} w={2 * s} d={2 * s} z={z + 16} h={10} c="#3b4252" o={0.22} />
            </g>
          )
        })}
        <line x1={0} y1={-(6 + 5 * 26)} x2={0} y2={-(6 + 5 * 26 + 26)} stroke="#c9a04a" strokeWidth="2.5" />
        {[0, 6, 12].map(k => <ellipse key={k} cx={0} cy={-(6 + 5 * 26 + 6 + k)} rx={4} ry={1.5} fill="#c9a04a" />)}
      </g>
    )
  },
  chateau: () => (
    <g>
      <Shadow rx={56} ry={22} />
      <polygon points={pts([p(-0.85, 0.85, 0), p(0.85, 0.85, 0), p(0.65, 0.65, 26), p(-0.65, 0.65, 26)])} fill="#8f8a95" />
      <polygon points={pts([p(0.85, -0.85, 0), p(0.85, 0.85, 0), p(0.65, 0.65, 26), p(0.65, -0.65, 26)])} fill="#75707e" />
      <polygon points={pts([p(-0.65, -0.65, 26), p(0.65, -0.65, 26), p(0.65, 0.65, 26), p(-0.65, 0.65, 26)])} fill="#a5a0ab" />
      {[0, 1, 2].map(i => {
        const s = 0.55 - i * 0.14, z = 26 + i * 30
        return (
          <g key={i}>
            <Box x={-s} y={-s} w={2 * s} d={2 * s} z={z} h={20} c="#f7f3ea" />
            {[-0.5, 0, 0.5].map(k => <FrontPanel key={k} d={2 * s} u1={k * s - 0.04} u2={k * s + 0.04} z1={z + 8} z2={z + 14} c="#3b3f4c" />)}
            <Roof x={-s} y={-s} w={2 * s} d={2 * s} z={z + 20} h={i === 2 ? 20 : 12} c="#4f6b6a" o={0.2} />
          </g>
        )
      })}
      {(() => { const z = 26 + 2 * 30 + 40; return <><circle cx={-6} cy={-z} r={2.6} fill="#e8b86b" /><circle cx={6} cy={-z} r={2.6} fill="#e8b86b" /></> })()}
    </g>
  ),
}

/** Points lumineux (la nuit) : [x, y, rayon, couleur] en coordonnées de l'élément */
export const GLOWS: Record<string, [number, number, number, string][]> = {
  lanterne: [[0, -(10 + 16), 14, "#ffcf6e"]],
  lampions: [[-8, -36, 12, "#ff8a5c"], [8, -40, 12, "#ffd27a"]],
  maison: [[p(0, 0.39, 12)[0], p(0, 0.39, 12)[1], 16, "#ffcf6e"]],
  echoppe: [[0, -8, 20, "#ffb56a"]],
  temple: [[0, -10, 22, "#ffcf6e"]],
  pavillon: [[0, -14, 22, "#ffd27a"]],
  pagode: [[0, -30, 16, "#ffcf6e"]],
  chateau: [[0, -40, 18, "#ffd27a"]],
  onsen: [[0, -2, 26, "#bff3ff"]],
}
