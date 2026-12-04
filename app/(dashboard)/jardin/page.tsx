"use client"

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { motion } from "framer-motion"
import { Loader2, Lock, Download, Play, Flower2, Clock, Sprout, ArrowLeft, Eye } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useTheme } from "@/lib/theme"
import { localDay } from "@/lib/xp"
import { ZenGarden } from "@/components/zen-garden"
import { GARDEN_ITEMS, bloom as bloomOf, fmtMinutes, nextItem, type GardenData } from "@/lib/garden"
import { cn } from "@/lib/utils"

type Visitor = { id: string; name: string; is_me: boolean; total_xp: number; hours: number }

/** Image PNG du jardin, prête à partager */
async function downloadGarden(svg: SVGSVGElement, g: GardenData) {
  const W = 1600, H = 1000, SCENE = 900
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute("width", String(W)); clone.setAttribute("height", String(Math.round(W * 0.6)))
  clone.setAttribute("preserveAspectRatio", "xMidYMid slice")
  const xml = new XMLSerializer().serializeToString(clone)
  const img = new Image()
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml)
  await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko })
  const canvas = document.createElement("canvas")
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext("2d")!
  ctx.fillStyle = "#1d1328"; ctx.fillRect(0, 0, W, H)
  ctx.drawImage(img, 0, 0, W, SCENE)
  ctx.fillStyle = "#1d1328"; ctx.fillRect(0, SCENE, W, H - SCENE)
  ctx.fillStyle = "#f7b6c8"; ctx.font = "600 44px Georgia, serif"; ctx.textBaseline = "middle"
  ctx.fillText(g.is_me ? "Mon jardin Kanzen" : `Le jardin de ${g.name.split(" ")[0]}`, 56, SCENE + 50)
  ctx.fillStyle = "#e8b86b"; ctx.font = "600 30px Georgia, serif"; ctx.textAlign = "right"
  ctx.fillText(`${fmtMinutes(g.minutes)} de focus`, W - 56, SCENE + 50)
  const a = document.createElement("a")
  a.download = "mon-jardin-kanzen.png"
  a.href = canvas.toDataURL("image/png")
  a.click()
}

function Garden() {
  const params = useSearchParams()
  const who = params.get("u")
  const { theme } = useTheme()
  const svgRef = useRef<SVGSVGElement>(null)
  const [g, setG] = useState<GardenData | null>(null)
  const [state, setState] = useState<"loading" | "ok" | "hidden">("loading")
  const [others, setOthers] = useState<Visitor[]>([])

  useEffect(() => {
    setState("loading")
    const supabase = createClient()
    supabase.rpc("garden", who ? { p_user: who } : {}).then(({ data }) => {
      if (!data) { setState("hidden"); return }
      setG(data as GardenData); setState("ok")
    })
    supabase.rpc("leaderboard", { p_today: localDay() }).then(({ data }) => {
      setOthers(((data as (Visitor & { hidden: boolean })[]) ?? []).filter(u => !u.hidden && !u.is_me && u.id !== who).slice(0, 8))
    })
  }, [who])

  const petals = useMemo(() => Array.from({ length: 10 }, (_, i) => ({
    left: (i * 37 + 11) % 100, delay: (i * 2.3) % 12, duration: 11 + (i * 3.1) % 8, size: 8 + (i % 3) * 3,
  })), [])

  if (state === "loading") return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>
  if (state === "hidden" || !g) return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 text-center">
      <p className="text-2xl font-bold">Ce jardin est privé</p>
      <p className="text-white/65">Cet élève a choisi de ne pas apparaître dans le classement.</p>
      <Link href="/jardin" className="mt-2 rounded-xl bg-brand px-5 py-3 font-semibold text-on-brand">Mon jardin</Link>
    </div>
  )

  const day = theme === "day"
  const next = nextItem(g.points)
  const prevAt = [...GARDEN_ITEMS].reverse().find(i => g.points >= i.at)?.at ?? 0
  const progress = next ? Math.min(100, ((g.points - prevAt) / (next.at - prevAt)) * 100) : 100
  const owned = GARDEN_ITEMS.filter(i => g.points >= i.at).length
  const bloom = bloomOf(g.active7)
  const treeUnlocked = g.points >= 700
  const first = g.name.split(" ")[0]

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {!g.is_me && <Link href="/jardin" className="mb-1 inline-flex items-center gap-1 text-sm text-white/60 hover:text-white"><ArrowLeft className="h-3.5 w-3.5" /> Mon jardin</Link>}
          <h1 className="text-2xl font-bold sm:text-3xl">{g.is_me ? "Mon jardin" : `Le jardin de ${first}`}</h1>
          <p className="mt-1 text-white/65">
            {g.is_me ? "Chaque minute de focus le fait pousser. Il fleurit quand tu reviens souvent." : `${fmtMinutes(g.minutes)} de focus, pierre après pierre.`}
          </p>
        </div>
        <button onClick={() => svgRef.current && downloadGarden(svgRef.current, g).catch(() => {})}
          className="flex items-center gap-2 rounded-xl border border-line bg-panel px-4 py-2.5 text-sm font-semibold text-white/85 hover:text-white">
          <Download className="h-4 w-4" /> Télécharger l'image
        </button>
      </motion.div>

      {/* La scène */}
      <div className="relative isolate aspect-[4/3] w-full overflow-hidden rounded-3xl border border-line shadow-[0_24px_60px_rgba(40,10,40,0.18)] sm:aspect-[5/3]">
        <ZenGarden ref={svgRef} points={g.points} active7={g.active7} day={day} className="absolute inset-0 h-full w-full" />
        {treeUnlocked && bloom > 0 && petals.slice(0, Math.ceil(petals.length * bloom)).map((p, i) => (
          <span key={i} aria-hidden="true" className="kz-petal pointer-events-none absolute top-0 block"
            style={{ left: `${p.left}%`, width: p.size, height: p.size * 0.65, borderRadius: "70% 0 70% 0",
              background: day ? "#f08db0" : "#f9c3d3", animation: `kz-petal-fall ${p.duration}s linear ${p.delay}s infinite`, opacity: 0 }} />
        ))}
        {g.points < 15 && (
          <div className="absolute inset-x-0 bottom-6 mx-auto w-fit max-w-[90%] rounded-2xl px-4 py-3 text-center text-sm font-semibold text-white backdrop-blur-md"
            style={{ background: day ? "rgba(255,250,246,.8)" : "rgba(29,19,40,.7)" }}>
            {g.is_me ? "Ton jardin est encore vide. 15 minutes de focus et tu poses ta première pierre." : "Ce jardin attend sa première pierre."}
          </div>
        )}
      </div>

      {/* Chiffres */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-4 backdrop-blur-xl">
          <Clock className="h-5 w-5 flex-shrink-0 text-brand" />
          <div><p className="font-bold text-white">{fmtMinutes(g.minutes)} de focus</p><p className="text-xs text-white/60">{g.sessions} session{g.sessions > 1 ? "s" : ""}</p></div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-4 backdrop-blur-xl">
          <Sprout className="h-5 w-5 flex-shrink-0 text-brand" />
          <div><p className="font-bold text-white">{owned} / {GARDEN_ITEMS.length} éléments</p><p className="text-xs text-white/60">{owned === GARDEN_ITEMS.length ? "Jardin complet !" : "dans le jardin"}</p></div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-4 backdrop-blur-xl">
          <Flower2 className="h-5 w-5 flex-shrink-0 text-gold" />
          <div>
            <p className="font-bold text-white">{!treeUnlocked ? "Cerisier à venir" : bloom >= 1 ? "Cerisier en pleine floraison" : bloom > 0 ? "Cerisier en fleurs" : "Branches nues"}</p>
            <p className="text-xs text-white/60">{g.active7} jour{g.active7 > 1 ? "s" : ""} de travail sur les 7 derniers</p>
          </div>
        </div>
      </div>

      {/* Prochain élément */}
      {g.is_me && (
        <div className="rounded-2xl border border-line bg-panel p-5 backdrop-blur-xl">
          {next ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-white/55">Prochain élément</p>
                  <p className="mt-0.5 text-lg font-bold text-white">{next.name}</p>
                  <p className="text-sm text-white/65">Encore {fmtMinutes(next.at - g.points)} de focus</p>
                </div>
                <Link href="/focus" className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand">
                  <Play className="h-4 w-4 fill-current" /> Lancer une session
                </Link>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
                <motion.div className="h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1 }} />
              </div>
            </>
          ) : <p className="font-semibold text-white">Ton jardin est complet. Tes prochaines heures font fleurir le cerisier encore plus longtemps.</p>}
          {g.distracted > 0 && (
            <p className="mt-3 text-sm text-white/60">
              {g.distracted} session{g.distracted > 1 ? "s" : ""} où tu as quitté Kanzen n'{g.distracted > 1 ? "ont" : "a"} compté que moitié : des pétales sont tombés.
            </p>
          )}
        </div>
      )}

      {/* Collection */}
      <div className="rounded-2xl border border-line bg-panel p-5 backdrop-blur-xl">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/60">Les éléments du jardin</h2>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {GARDEN_ITEMS.map(i => {
            const have = g.points >= i.at
            return (
              <li key={i.id} className={cn("flex items-start gap-3 rounded-xl px-3 py-2.5", have ? "bg-[color-mix(in_srgb,var(--brand)_10%,transparent)]" : "opacity-60")}>
                <span className={cn("mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full", have ? "bg-brand text-on-brand" : "bg-white/10 text-white/60")}>
                  {have ? <Sprout className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-white">{i.name}</span>
                  <span className="block text-xs text-white/60">{have ? i.text : `À ${fmtMinutes(i.at)} de focus`}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </div>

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
