"use client"

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import {
  Loader2, Download, Play, ArrowLeft, Eye, Coins, ZoomIn, ZoomOut, X, Move, FlipHorizontal2, Archive, Check, Store, Info,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useTheme } from "@/lib/theme"
import { localDay } from "@/lib/xp"
import { TownMap, ItemPreview, type Ghost } from "@/components/town-map"
import { CATALOG, CATS, ITEM, SIZE, REWARD_TABLE, type Cat, type TownData, type TownObject } from "@/lib/town"
import { cn } from "@/lib/utils"

type Visitor = { id: string; name: string; is_me: boolean; hidden: boolean }
type Mode = { kind: "buy"; item: string } | { kind: "move"; id: string; item: string } | null

const ERRORS: Record<string, string> = {
  "pas assez de pièces": "Pas assez de pièces pour l'instant. Une session de focus et ça repart !",
  "place occupée": "Cette place est déjà prise.",
  "déjà posé": "Ce sol est déjà posé ici.",
  "jardin plein": "Ton jardin est plein : range quelques éléments.",
}

async function downloadTown(svg: SVGSVGElement, name: string, isMe: boolean) {
  const W = 1400, H = 1020, BAND = 110
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute("width", String(W)); clone.setAttribute("height", String(H))
  const xml = new XMLSerializer().serializeToString(clone)
  const img = new Image()
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml)
  await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko })
  const canvas = document.createElement("canvas")
  canvas.width = W; canvas.height = H + BAND
  const ctx = canvas.getContext("2d")!
  ctx.drawImage(img, 0, 0, W, H)
  ctx.fillStyle = "#1c1611"; ctx.fillRect(0, H, W, BAND)
  ctx.fillStyle = "#7ddba3"; ctx.font = "700 44px system-ui, sans-serif"; ctx.textBaseline = "middle"
  ctx.fillText(isMe ? "Mon jardin StudySeal" : `Le jardin de ${name}`, 50, H + BAND / 2)
  const a = document.createElement("a")
  a.download = "mon-jardin-studyseal.png"
  a.href = canvas.toDataURL("image/png")
  a.click()
}

function Garden() {
  const params = useSearchParams()
  const who = params.get("u")
  const { theme } = useTheme()
  const svgRef = useRef<SVGSVGElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const [t, setT] = useState<TownData | null>(null)
  const [state, setState] = useState<"loading" | "ok" | "hidden">("loading")
  const [others, setOthers] = useState<Visitor[]>([])
  const [cat, setCat] = useState<Cat>("nature")
  const [mode, setMode] = useState<Mode>(null)
  const [ghostAt, setGhostAt] = useState<{ x: number; y: number } | null>(null)
  const [flip, setFlip] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase.rpc("town", who ? { p_user: who } : {})
    if (!data) { setState("hidden"); return }
    setT(data as TownData); setState("ok")
  }, [who])

  useEffect(() => {
    setState("loading"); setMode(null); setSelected(null)
    load()
    createClient().rpc("leaderboard", { p_today: localDay() }).then(({ data }) => {
      setOthers(((data as Visitor[]) ?? []).filter(u => !u.hidden && !u.is_me && u.id !== who).slice(0, 8))
    })
  }, [who, load])

  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(null), 3200); return () => clearTimeout(id) }, [toast])

  // Zoom : on garde le centre de la carte au centre
  useEffect(() => {
    const el = scroller.current
    if (el) { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; el.scrollTop = (el.scrollHeight - el.clientHeight) / 2 }
  }, [zoom])

  const groundKind = useMemo(() => {
    const m = new Map<string, string>()
    for (const g of t?.ground ?? []) m.set(`${g.x},${g.y}`, g.kind)
    return m
  }, [t])

  const placed = useMemo(() => (t?.objects ?? []).filter(o => o.x !== null), [t])
  const stored = useMemo(() => (t?.objects ?? []).filter(o => o.x === null), [t])

  function objectAt(x: number, y: number, except?: string) {
    return placed.find(o => {
      if (o.id === except) return false
      const it = ITEM[o.item]
      return it && x >= o.x! && x < o.x! + it.w && y >= o.y! && y < o.y! + it.d
    })
  }

  function canPlace(item: string, x: number, y: number, except?: string) {
    const it = ITEM[item]
    if (!it || x < 0 || y < 0 || x + it.w > SIZE || y + it.d > SIZE) return false
    if (it.cat === "sol") return (groundKind.get(`${x},${y}`) ?? "herbe") !== item && (t?.balance ?? 0) >= it.price
    for (let i = 0; i < it.w; i++) for (let j = 0; j < it.d; j++) if (objectAt(x + i, y + j, except)) return false
    return true
  }

  const ghost: Ghost | null = mode && ghostAt
    ? { item: mode.item, x: ghostAt.x, y: ghostAt.y, flip, ok: canPlace(mode.item, ghostAt.x, ghostAt.y, mode.kind === "move" ? mode.id : undefined) }
    : null

  async function confirm(x: number, y: number) {
    if (!mode || !t || busy) return
    const supabase = createClient()
    setBusy(true)
    if (mode.kind === "buy") {
      const it = ITEM[mode.item]
      const { data, error } = await supabase.rpc("town_buy", { p_item: mode.item, p_x: x, p_y: y, p_flip: flip })
      setBusy(false)
      if (error) { setToast(ERRORS[error.message] ?? "Oups, ça n'a pas marché. Réessaie."); return }
      const res = data as { balance: number; id: string | null }
      if (it.cat === "sol") {
        setT({ ...t, balance: res.balance, ground: [...t.ground.filter(g => g.x !== x || g.y !== y), { x, y, kind: mode.item }] })
        if (res.balance < it.price) { setMode(null); setGhostAt(null) }
      } else {
        setT({ ...t, balance: res.balance, objects: [...t.objects, { id: res.id!, item: mode.item, x, y, flip }] })
        setMode(null); setGhostAt(null)
        setToast(`${it.name} : posé !`)
      }
    } else {
      const { error } = await supabase.rpc("town_move", { p_id: mode.id, p_x: x, p_y: y, p_flip: flip })
      setBusy(false)
      if (error) { setToast(ERRORS[error.message] ?? "Oups, ça n'a pas marché. Réessaie."); return }
      setT({ ...t, objects: t.objects.map(o => o.id === mode.id ? { ...o, x, y, flip } : o) })
      setMode(null); setGhostAt(null); setSelected(mode.id)
    }
  }

  function onTile(x: number, y: number) {
    if (!t?.is_me) return
    if (mode) {
      // 1er appui : aperçu ; 2e appui sur la même case (ou clic après survol) : on pose
      if (ghostAt && ghostAt.x === x && ghostAt.y === y && canPlace(mode.item, x, y, mode.kind === "move" ? mode.id : undefined)) confirm(x, y)
      else setGhostAt({ x, y })
      return
    }
    setSelected(objectAt(x, y)?.id ?? null)
  }

  async function update(o: TownObject, patch: { x: number | null; y: number | null; flip: boolean }) {
    if (!t) return
    setBusy(true)
    const { error } = await createClient().rpc("town_move", { p_id: o.id, p_x: patch.x, p_y: patch.y, p_flip: patch.flip })
    setBusy(false)
    if (error) { setToast(ERRORS[error.message] ?? "Oups, ça n'a pas marché. Réessaie."); return }
    setT({ ...t, objects: t.objects.map(x => x.id === o.id ? { ...x, ...patch } : x) })
  }

  function startBuy(item: string) {
    setSelected(null); setFlip(false); setGhostAt(null); setMode({ kind: "buy", item })
    document.getElementById("kz-map")?.scrollIntoView({ behavior: "smooth", block: "center" })
  }

  if (state === "loading") return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>
  if (state === "hidden" || !t) return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 text-center">
      <p className="text-2xl font-bold">Ce jardin est privé</p>
      <p className="text-white/65">Cet élève a choisi de ne pas apparaître dans le classement.</p>
      <Link href="/jardin" className="mt-2 rounded-xl bg-brand px-5 py-3 font-semibold text-on-brand">Mon jardin</Link>
    </div>
  )

  const night = theme === "night"
  const first = t.name.split(" ")[0]
  const balance = t.balance ?? 0
  const sel = selected ? placed.find(o => o.id === selected) : null
  const modeItem = mode ? ITEM[mode.item] : null

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {!t.is_me && <Link href="/jardin" className="mb-1 inline-flex items-center gap-1 text-sm text-white/60 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> Mon jardin</Link>}
          <h1 className="text-2xl font-bold sm:text-3xl">{t.is_me ? "Mon jardin" : `Le jardin de ${first}`}</h1>
          <p className="mt-1 text-white/65">
            {t.is_me ? "Il pousse avec tes révisions : chaque minute passée sur un chapitre te rapporte des pièces. Achète et place ce que tu veux." : `${placed.length} élément${placed.length > 1 ? "s" : ""} posé${placed.length > 1 ? "s" : ""}, révision après révision.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {t.is_me && (
            <span className="inline-flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--gold)_14%,transparent)] px-4 py-2.5 text-base font-bold text-gold">
              <Coins className="h-5 w-5" /> {balance.toLocaleString("fr-FR")} <span className="text-sm font-semibold">pièces</span>
            </span>
          )}
          <button onClick={() => svgRef.current && downloadTown(svgRef.current, first, t.is_me).catch(() => {})}
            className="flex items-center gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-sm font-semibold text-white/85 hover:text-white">
            <Download className="h-4 w-4" /> Image
          </button>
        </div>
      </motion.div>

      {/* La carte */}
      <div id="kz-map" className="relative overflow-hidden rounded-3xl border border-line shadow-[0_24px_60px_rgba(40,10,40,0.18)]">
        <div ref={scroller} className="overflow-auto" style={{ maxHeight: zoom > 1 ? "70vh" : undefined }}>
          <div style={{ width: `${zoom * 100}%` }}>
            <TownMap ref={svgRef} objects={t.objects} ground={t.ground} night={night}
              selectedId={mode ? null : selected} hiddenId={mode?.kind === "move" ? mode.id : null}
              ghost={ghost} showGrid={!!mode}
              onTile={t.is_me ? onTile : undefined}
              onHover={mode ? (x, y) => { if (window.matchMedia("(hover: hover)").matches) setGhostAt({ x, y }) } : undefined}
              onObject={t.is_me && !mode ? id => setSelected(s => s === id ? null : id) : undefined}
              className="block h-auto w-full touch-manipulation select-none" />
          </div>
        </div>

        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button aria-label="Zoomer" onClick={() => setZoom(z => Math.min(2.2, +(z + 0.6).toFixed(1)))} disabled={zoom >= 2.2}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface/90 text-white/80 backdrop-blur disabled:opacity-40"><ZoomIn className="h-4 w-4" /></button>
          <button aria-label="Dézoomer" onClick={() => setZoom(z => Math.max(1, +(z - 0.6).toFixed(1)))} disabled={zoom <= 1}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface/90 text-white/80 backdrop-blur disabled:opacity-40"><ZoomOut className="h-4 w-4" /></button>
        </div>

        {t.is_me && placed.length === 0 && !mode && (
          <div className="pointer-events-none absolute inset-x-0 top-4 mx-auto w-fit max-w-[85%] rounded-2xl bg-surface/90 px-4 py-2.5 text-center text-sm font-semibold text-white backdrop-blur">
            Tu as {balance} pièces : choisis un élément dans la boutique, puis touche une case.
          </div>
        )}

        {/* Barre de pose */}
        <AnimatePresence>
          {mode && modeItem && (
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
              className="flex flex-wrap items-center gap-2 border-t border-line bg-surface/95 p-2.5">
              <ItemPreview item={mode.item} className="h-11 w-11 flex-shrink-0" />
              <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto">
                <p className="truncate text-sm font-bold text-white">{modeItem.name}{mode.kind === "buy" && <span className="ml-1.5 whitespace-nowrap font-semibold text-gold">{modeItem.price} pièces</span>}</p>
                <p className="text-xs text-white/65">
                  {!ghostAt ? (modeItem.cat === "sol" ? "Touche les cases à peindre." : "Touche une case pour choisir l'emplacement.")
                    : ghost?.ok ? "Touche encore la case, ou valide." : modeItem.cat === "sol" && balance < modeItem.price ? "Plus assez de pièces." : "Place impossible ici."}
                </p>
              </div>
              {modeItem.cat !== "sol" && (
                <button onClick={() => setFlip(f => !f)} aria-label="Retourner" className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-white/80"><FlipHorizontal2 className="h-4 w-4" /></button>
              )}
              <button onClick={() => { setMode(null); setGhostAt(null) }} aria-label="Annuler" className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-white/80"><X className="h-4 w-4" /></button>
              <button onClick={() => ghostAt && confirm(ghostAt.x, ghostAt.y)} disabled={!ghost?.ok || busy}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-bold text-on-brand disabled:opacity-40">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {mode.kind === "buy" ? "Poser" : "Déplacer"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Élément sélectionné */}
        <AnimatePresence>
          {!mode && sel && (
            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
              className="flex flex-wrap items-center gap-2 border-t border-line bg-surface/95 p-2.5">
              <ItemPreview item={sel.item} className="h-11 w-11 flex-shrink-0" />
              <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto">
                <p className="truncate text-sm font-bold text-white">{ITEM[sel.item]?.name}</p>
                <p className="truncate text-xs text-white/65">{ITEM[sel.item]?.text}</p>
              </div>
              <button onClick={() => { setFlip(sel.flip); setGhostAt({ x: sel.x!, y: sel.y! }); setMode({ kind: "move", id: sel.id, item: sel.item }) }}
                className="flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold text-white/85"><Move className="h-4 w-4" /> Déplacer</button>
              <button onClick={() => update(sel, { x: sel.x, y: sel.y, flip: !sel.flip })} aria-label="Retourner" disabled={busy}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-white/80"><FlipHorizontal2 className="h-4 w-4" /></button>
              <button onClick={() => { update(sel, { x: null, y: null, flip: sel.flip }); setSelected(null) }} disabled={busy}
                className="flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold text-white/85"><Archive className="h-4 w-4" /> Ranger</button>
              <button onClick={() => setSelected(null)} aria-label="Fermer" className="flex h-10 w-10 items-center justify-center rounded-xl text-white/60"><X className="h-4 w-4" /></button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="status"
              className="absolute inset-x-0 top-4 mx-auto w-fit max-w-[85%] rounded-2xl bg-surface/95 px-4 py-2.5 text-center text-sm font-semibold text-white shadow-xl backdrop-blur">
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {t.is_me && (
        <>
          {/* Rangés */}
          {stored.length > 0 && (
            <div className="rounded-2xl border border-line bg-panel p-4 backdrop-blur-xl">
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/60">Rangés ({stored.length})</h2>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {stored.map(o => (
                  <button key={o.id} onClick={() => { setSelected(null); setFlip(o.flip); setGhostAt(null); setMode({ kind: "move", id: o.id, item: o.item }); document.getElementById("kz-map")?.scrollIntoView({ behavior: "smooth", block: "center" }) }}
                    className="flex w-24 flex-shrink-0 flex-col items-center rounded-xl border border-line p-2 text-xs text-white/80 hover:border-white/30">
                    <ItemPreview item={o.item} className="h-14 w-14" />
                    <span className="mt-1 line-clamp-1">{ITEM[o.item]?.name}</span>
                    <span className="font-semibold text-brand">Replacer</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Boutique */}
          <div className="rounded-2xl border border-line bg-panel p-4 backdrop-blur-xl sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-white"><Store className="h-5 w-5 text-brand" /> Boutique</h2>
              <div className="flex gap-1 rounded-xl border border-line p-1">
                {CATS.map(c => (
                  <button key={c.id} onClick={() => setCat(c.id)}
                    className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold", cat === c.id ? "bg-brand text-on-brand" : "text-white/70 hover:text-white")}>{c.label}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {CATALOG.filter(i => i.cat === cat).map(i => {
                const afford = balance >= i.price
                const active = mode?.kind === "buy" && mode.item === i.id
                return (
                  <button key={i.id} onClick={() => afford && startBuy(i.id)} disabled={!afford}
                    className={cn("flex flex-col items-center rounded-2xl border p-3 text-center transition",
                      active ? "border-brand bg-[color-mix(in_srgb,var(--brand)_12%,transparent)]" : "border-line hover:border-white/30",
                      !afford && "cursor-not-allowed opacity-50")}>
                    <ItemPreview item={i.id} className={cn("w-full", i.cat === "sol" ? "h-14" : "h-24")} />
                    <span className="mt-2 text-sm font-semibold text-white">{i.name}</span>
                    <span className="mt-0.5 line-clamp-2 min-h-[2rem] text-xs text-white/55">{i.text}</span>
                    <span className={cn("mt-2 inline-flex items-center gap-1 text-sm font-bold", afford ? "text-gold" : "text-white/60")}>
                      <Coins className="h-3.5 w-3.5" /> {i.price}{i.w > 1 && <span className="ml-1 text-xs font-normal text-white/55">· 2×2</span>}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Gagner des pièces */}
          <div className="rounded-2xl border border-line bg-panel p-5 backdrop-blur-xl">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 font-bold text-white"><Info className="h-4 w-4 text-brand" /> Faire pousser ton jardin</h2>
                <p className="mt-1 text-sm text-white/65">Révise un chapitre du plan du soir : plus la session est longue, plus le bonus est grand. Si tu quittes StudySeal plus d'une minute pendant la session, elle rapporte moitié moins.</p>
              </div>
              <Link href="/focus" className="kz-cta flex min-h-11 flex-shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold">
                <Play className="h-4 w-4 fill-current" /> Réviser un chapitre
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {REWARD_TABLE.map(r => (
                <div key={r.minutes} className="rounded-xl border border-line px-3 py-2.5 text-center">
                  <p className="text-xs text-white/60">{r.minutes} min</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 font-bold text-gold"><Coins className="h-3.5 w-3.5" /> {r.coins}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Visiter */}
      {others.length > 0 && (
        <div className="rounded-2xl border border-line bg-panel p-5 backdrop-blur-xl">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/60">Visiter d'autres jardins</h2>
          <div className="flex flex-wrap gap-2">
            {others.map(o => (
              <Link key={o.id} href={`/jardin?u=${o.id}`}
                className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-white/85 hover:border-white/30 hover:text-white">
                <Eye className="h-3.5 w-3.5 text-brand" /> {o.name.split(" ")[0]}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default function JardinPage() {
  return <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>}><Garden /></Suspense>
}
