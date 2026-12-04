"use client"

// Carte isométrique du jardin : sols, éléments posés, aperçu avant de poser, ambiance de nuit.

import { forwardRef, useMemo, type PointerEvent } from "react"
import { GroundTile, ITEM_ART, GLOWS, TW, TH, p, shade } from "@/components/town-art"
import { ITEM, SIZE, type TownGround, type TownObject } from "@/lib/town"

export type Ghost = { item: string; x: number; y: number; flip: boolean; ok: boolean }

type Props = {
  objects: TownObject[]
  ground: TownGround[]
  night: boolean
  selectedId?: string | null
  hiddenId?: string | null
  ghost?: Ghost | null
  showGrid?: boolean
  onTile?: (x: number, y: number) => void
  onHover?: (x: number, y: number) => void
  onObject?: (id: string) => void
  className?: string
}

export const VIEWBOX = "-350 -165 700 510"
const THICK = 16

function footprint(x: number, y: number, w: number, d: number) {
  return [p(x, y), p(x + w, y), p(x + w, y + d), p(x, y + d)].map(([a, b]) => `${a},${b}`).join(" ")
}

export function ItemNode({ item, x, y, flip }: { item: string; x: number; y: number; flip: boolean }) {
  const it = ITEM[item]
  if (!it) return null
  const [tx, ty] = p(x + it.w / 2, y + it.d / 2)
  return (
    <g transform={`translate(${tx} ${ty})${flip ? " scale(-1 1)" : ""}`}>
      {ITEM_ART[item]?.()}
    </g>
  )
}

export const TownMap = forwardRef<SVGSVGElement, Props>(function TownMap(
  { objects, ground, night, selectedId, hiddenId, ghost, showGrid, onTile, onHover, onObject, className }, ref) {

  const groundMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const g of ground) m.set(`${g.x},${g.y}`, g.kind)
    return m
  }, [ground])

  const placed = useMemo(() => objects
    .filter(o => o.x !== null && o.y !== null && o.id !== hiddenId && ITEM[o.item])
    .sort((a, b) => {
      const A = ITEM[a.item], B = ITEM[b.item]
      return (a.x! + A.w / 2 + a.y! + A.d / 2) - (b.x! + B.w / 2 + b.y! + B.d / 2) || a.x! - b.x!
    }), [objects, hiddenId])

  function tileAt(e: PointerEvent<SVGSVGElement>) {
    const svg = e.currentTarget
    const ctm = svg.getScreenCTM()
    if (!ctm) return null
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    const gx = Math.floor((pt.x / (TW / 2) + pt.y / (TH / 2)) / 2)
    const gy = Math.floor((pt.y / (TH / 2) - pt.x / (TW / 2)) / 2)
    if (gx < 0 || gy < 0 || gx >= SIZE || gy >= SIZE) return null
    return { x: gx, y: gy }
  }

  const sel = selectedId ? objects.find(o => o.id === selectedId) : null
  const selIt = sel ? ITEM[sel.item] : null
  const ghostIt = ghost ? ITEM[ghost.item] : null
  const isGroundGhost = ghostIt?.cat === "sol"

  const tiles = []
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    tiles.push(<GroundTile key={`${x},${y}`} x={x} y={y} kind={(isGroundGhost && ghost!.x === x && ghost!.y === y) ? ghost!.item : (groundMap.get(`${x},${y}`) ?? "herbe")} />)
  }

  const earth = night ? "#5b4a52" : "#a77b58"
  return (
    <svg ref={ref} viewBox={VIEWBOX} className={className} role="img" aria-label="Carte du jardin"
      onPointerMove={e => { const t = tileAt(e); if (t && onHover) onHover(t.x, t.y) }}
      onClick={e => {
        const target = e.target as Element
        const objId = target.closest?.("[data-obj]")?.getAttribute("data-obj")
        if (objId && onObject && !ghost) { onObject(objId); return }
        const t = tileAt(e as unknown as PointerEvent<SVGSVGElement>)
        if (t && onTile) onTile(t.x, t.y)
      }}>
      <defs>
        <linearGradient id="kz-town-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? "#1f1837" : "#eef6e4"} />
          <stop offset="1" stopColor={night ? "#2d2446" : "#f8f1e3"} />
        </linearGradient>
        <filter id="kz-glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <rect x="-350" y="-165" width="700" height="510" fill="url(#kz-town-sky)" />

      {/* Socle */}
      <polygon points={[p(0, SIZE), p(SIZE, SIZE), p(SIZE, SIZE, -THICK), p(0, SIZE, -THICK)].map(a => a.join(",")).join(" ")} fill={earth} />
      <polygon points={[p(SIZE, 0), p(SIZE, SIZE), p(SIZE, SIZE, -THICK), p(SIZE, 0, -THICK)].map(a => a.join(",")).join(" ")} fill={shade(earth, -0.2)} />
      <polygon points={[p(0, SIZE), p(SIZE, SIZE), p(SIZE, SIZE, -4), p(0, SIZE, -4)].map(a => a.join(",")).join(" ")} fill={night ? "#3f6b3c" : "#6fae4d"} />
      <polygon points={[p(SIZE, 0), p(SIZE, SIZE), p(SIZE, SIZE, -4), p(SIZE, 0, -4)].map(a => a.join(",")).join(" ")} fill={night ? "#345a32" : "#5e9a41"} />

      {tiles}
      {showGrid && <g stroke="rgba(40,60,20,0.18)" strokeWidth="0.8">
        {Array.from({ length: SIZE + 1 }, (_, i) => {
          const [a1, b1] = p(i, 0), [a2, b2] = p(i, SIZE), [c1, d1] = p(0, i), [c2, d2] = p(SIZE, i)
          return <g key={i}><line x1={a1} y1={b1} x2={a2} y2={b2} /><line x1={c1} y1={d1} x2={c2} y2={d2} /></g>
        })}
      </g>}

      {sel && selIt && sel.x !== null && (
        <polygon points={footprint(sel.x, sel.y!, selIt.w, selIt.d)} fill="rgba(232,184,107,0.35)" stroke="#e8b86b" strokeWidth="2" />
      )}
      {ghost && ghostIt && (
        <polygon points={footprint(ghost.x, ghost.y, ghostIt.w, ghostIt.d)}
          fill={ghost.ok ? "rgba(120,200,110,0.35)" : "rgba(230,80,80,0.35)"} stroke={ghost.ok ? "#4f9b45" : "#d64545"} strokeWidth="2" />
      )}

      {placed.map(o => (
        <g key={o.id} data-obj={o.id} style={{ cursor: onObject ? "pointer" : undefined, pointerEvents: ghost ? "none" : undefined }}>
          <ItemNode item={o.item} x={o.x!} y={o.y!} flip={o.flip} />
        </g>
      ))}
      {ghost && ghostIt && !isGroundGhost && (
        <g opacity="0.75" style={{ pointerEvents: "none" }}><ItemNode item={ghost.item} x={ghost.x} y={ghost.y} flip={ghost.flip} /></g>
      )}

      {night && (
        <>
          <rect x="-350" y="-165" width="700" height="510" fill="#1a1440" opacity="0.38" style={{ pointerEvents: "none" }} />
          <g style={{ pointerEvents: "none" }}>
            {placed.filter(o => GLOWS[o.item]).map(o => {
              const it = ITEM[o.item], [tx, ty] = p(o.x! + it.w / 2, o.y! + it.d / 2)
              return (
                <g key={o.id} transform={`translate(${tx} ${ty})${o.flip ? " scale(-1 1)" : ""}`}>
                  {GLOWS[o.item].map(([gx, gy, r, c], i) => <circle key={i} cx={gx} cy={gy} r={r * 0.75} fill={c} opacity="0.6" filter="url(#kz-glow)" style={{ mixBlendMode: "screen" }} />)}
                </g>
              )
            })}
          </g>
        </>
      )}
    </svg>
  )
})

/** Petit aperçu d'un élément sur sa case (boutique) */
export function ItemPreview({ item, className }: { item: string; className?: string }) {
  const it = ITEM[item]
  if (!it) return null
  const big = it.w > 1
  const vb = big ? "-80 -150 160 200" : it.cat === "sol" ? "-40 -24 80 48" : "-40 -78 80 102"
  return (
    <svg viewBox={vb} className={className} aria-hidden="true">
      {big
        ? <g>{[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => <GroundTile key={`${x}${y}`} x={x - 1} y={y - 1} kind="herbe" />)}</g>
        : <GroundTile x={-0.5} y={-0.5} kind={it.cat === "sol" ? item : "herbe"} />}
      {it.cat !== "sol" && <g transform={big ? "" : "translate(0 0)"}>{ITEM_ART[item]?.()}</g>}
    </svg>
  )
}
