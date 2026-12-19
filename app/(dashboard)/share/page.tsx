"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import { getProfile, getSessionName, type Profile } from "@/lib/db"
import { Download, Share2, Loader2, Copy, Check } from "lucide-react"
import { LOGO } from "@/lib/brand-svg"
import { GlassCard } from "@/components/ui/glass-card"
import { PageHero, Em } from "@/components/app-motion"
import Link from "next/link"

function getJungleRank(h: number) {
  if (h < 5)   return "Novice des Racines"
  if (h < 15)  return "Protecteur des Feuilles"
  if (h < 40)  return "Gardien de la Canopée"
  if (h < 80)  return "Sage Tropical"
  if (h < 150) return "Maître des Brumes"
  if (h < 300) return "Esprit de la Jungle"
  return "Souverain de l'Équilibre"
}

function getPlantEmoji(h: number) {
  if (h < 3)   return "🪴"
  if (h < 10)  return "🌱"
  if (h < 25)  return "🌿"
  if (h < 50)  return "🌲"
  if (h < 100) return "🌳"
  return "🐉"
}

type WeekStats = {
  focusHours: number
  sessionsCount: number
  tasksCompleted: number
  habitsCompleted: number
  streak: number
  topDay: string
}

export default function ShareProgressPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [profile, setProfile]   = useState<Profile | null>(null)
  const [weekStats, setWeekStats] = useState<WeekStats | null>(null)
  const [loading, setLoading]   = useState(true)
  const [copied, setCopied]     = useState(false)
  const [generated, setGenerated] = useState(false)

  const DAYS_FR = ["Dim","Lun","Mar","Mer","Jeu","Ven","Sam"]

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const p = await getProfile()
      setProfile(p)

      const weekStart = new Date()
      weekStart.setDate(weekStart.getDate() - 6)
      weekStart.setHours(0,0,0,0)

      const [sessionsRes, todosRes, habitsRes, logsRes] = await Promise.all([
        supabase.from("focus_sessions").select("duration, completed_at, session_type")
          .eq("user_id", user.id).gte("completed_at", weekStart.toISOString()),
        supabase.from("todos").select("completed").eq("user_id", user.id),
        supabase.from("habits").select("id").eq("user_id", user.id),
        supabase.from("habit_entries").select("habit_id, date")
          .eq("user_id", user.id).eq("completed", true)
          .gte("date", weekStart.toISOString().split("T")[0]),
      ])

      const sessions = sessionsRes.data ?? []
      const todos    = todosRes.data ?? []

      const focusMin = sessions.reduce((a,s) => a + (s.duration||0), 0)

      // Jour avec le plus de focus
      const dayMap: Record<string,number> = {}
      for (const s of sessions) {
        const d = DAYS_FR[new Date(s.completed_at).getDay()]
        dayMap[d] = (dayMap[d]??0) + (s.duration||0)
      }
      const topDay = Object.entries(dayMap).sort((a,b) => b[1]-a[1])[0]?.[0] ?? "—"

      setWeekStats({
        focusHours:      Math.round(focusMin / 60 * 10) / 10,
        sessionsCount:   sessions.length,
        tasksCompleted:  todos.filter(t => t.completed).length,
        habitsCompleted: new Set((logsRes.data??[]).map((l:any) => l.habit_id+l.date)).size,
        streak:          p?.streak ?? 0,
        topDay,
      })
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    if (!loading && profile && weekStats) {
      setTimeout(() => generateCanvas(), 300)
    }
  }, [loading, profile, weekStats])

  function generateCanvas() {
    const canvas = canvasRef.current
    if (!canvas || !profile || !weekStats) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const W = 1080, H = 1080
    canvas.width = W; canvas.height = H

    const INK = "#ffffff", SOFT = "rgba(255,255,255,0.78)"
    const css = getComputedStyle(document.body)
    const TITLE = css.getPropertyValue("--font-title").trim() || "'Helvetica Neue', Arial, sans-serif"
    const SANS = css.getPropertyValue("--font-body").trim() || "'Helvetica Neue', Arial, sans-serif"

    // ── Le dégradé vermillon de StudySeal ──
    const bg = ctx.createLinearGradient(0, 0, W * 0.55, H)
    bg.addColorStop(0, "#9c1b05"); bg.addColorStop(0.3, "#c4280a"); bg.addColorStop(0.55, "#d42f0b")
    bg.addColorStop(0.8, "#f2601a"); bg.addColorStop(1, "#ff8a2a")
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)
    // Lueurs
    const glow = (x: number, y: number, r: number, c: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c); g.addColorStop(1, "rgba(0,0,0,0)")
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    }
    glow(120, 80, 520, "rgba(255,176,46,0.35)"); glow(W - 60, H - 40, 560, "rgba(122,20,3,0.45)")
    // Le S du logo en filigrane
    ctx.save(); ctx.globalAlpha = 0.12; ctx.strokeStyle = "#fff"; ctx.lineCap = "round"
    ctx.translate(W - 520, 300); ctx.scale(6.4, 6.4); ctx.lineWidth = LOGO.stroke
    ctx.stroke(new Path2D(LOGO.top)); ctx.stroke(new Path2D(LOGO.bottom)); ctx.restore()

    // ── Marque ──
    ctx.textAlign = "left"
    ctx.save(); ctx.translate(90, 92)
    const tile = ctx.createLinearGradient(0, 0, 64, 64); tile.addColorStop(0, "#2a2a2e"); tile.addColorStop(1, "#0b0b0c")
    ctx.fillStyle = tile; roundRect(ctx, 0, 0, 64, 64, 16); ctx.fill()
    ctx.scale(0.64, 0.64); ctx.strokeStyle = "#fff"; ctx.lineCap = "round"; ctx.lineWidth = LOGO.stroke
    ctx.stroke(new Path2D(LOGO.top)); ctx.stroke(new Path2D(LOGO.bottom)); ctx.restore()
    ctx.fillStyle = INK; ctx.font = `700 40px ${TITLE}`; ctx.fillText("StudySeal", 172, 138)

    // ── Nom ──
    const name = (profile as Profile & { display_name?: string | null }).display_name ?? profile.name ?? profile.full_name?.split(" ")[0] ?? "Élève"
    ctx.fillStyle = SOFT; ctx.font = `500 30px ${SANS}`
    ctx.fillText(`La semaine de ${name}`, 90, 290)

    // ── Heures de focus, en grand, en dégradé jaune ──
    const big = ctx.createLinearGradient(90, 330, 700, 500)
    big.addColorStop(0, "#ffe14d"); big.addColorStop(0.5, "#ffc21a"); big.addColorStop(1, "#ff9f1c")
    ctx.fillStyle = big; ctx.font = `800 220px ${TITLE}`
    ctx.fillText(`${weekStats.focusHours.toLocaleString("fr-FR")} h`, 82, 500)
    ctx.fillStyle = INK; ctx.font = `600 36px ${SANS}`
    ctx.fillText("de concentration cette semaine", 90, 560)

    // ── 4 chiffres ──
    const stats = [
      { label: "Sessions", value: `${weekStats.sessionsCount}` },
      { label: "Tâches", value: `${weekStats.tasksCompleted}` },
      { label: "Habitudes", value: `${weekStats.habitsCompleted}` },
      { label: "Jours de suite", value: `${weekStats.streak}` },
    ]
    const gap = 20, statW = (W - 180 - gap * 3) / 4, statH = 150
    ctx.textAlign = "center"
    stats.forEach((st, i) => {
      const x = 90 + i * (statW + gap), y = 640
      ctx.fillStyle = "rgba(15,15,16,0.82)"; roundRect(ctx, x, y, statW, statH, 28); ctx.fill()
      ctx.fillStyle = INK; ctx.font = `700 64px ${TITLE}`; ctx.fillText(st.value, x + statW / 2, y + 82)
      ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = `500 22px ${SANS}`; ctx.fillText(st.label, x + statW / 2, y + 122)
    })

    // ── Niveau ──
    ctx.textAlign = "left"
    ctx.fillStyle = INK; ctx.font = `700 30px ${TITLE}`
    ctx.fillText(`Niveau ${profile.level}`, 90, 878)
    const xpPct = Math.min(profile.xp / (profile.xp_to_next_level || 500), 1)
    ctx.fillStyle = "rgba(255,255,255,0.22)"; roundRect(ctx, 290, 862, W - 380, 14, 7); ctx.fill()
    if (xpPct > 0) {
      const bar = ctx.createLinearGradient(290, 0, W - 90, 0); bar.addColorStop(0, "#ffe14d"); bar.addColorStop(1, "#ffb02e")
      ctx.fillStyle = bar; roundRect(ctx, 290, 862, Math.max(14, (W - 380) * xpPct), 14, 7); ctx.fill()
    }

    // ── Pied ──
    ctx.fillStyle = SOFT; ctx.font = `500 24px ${SANS}`
    ctx.fillText(`Révise avec moi sur ${window.location.host}`, 90, 990)

    setGenerated(true)
  }

  function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + r)
    ctx.lineTo(x + w, y + h - r)
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    ctx.lineTo(x + r, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - r)
    ctx.lineTo(x, y + r)
    ctx.quadraticCurveTo(x, y, x + r, y)
    ctx.closePath()
  }

  function handleDownload() {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement("a")
    link.download = `focusflow-progression-${new Date().toISOString().split("T")[0]}.png`
    link.href = canvas.toDataURL("image/png")
    link.click()
  }

  async function handleCopy() {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob(async (blob) => {
      if (!blob) return
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      } catch {
        handleDownload()
      }
    })
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <PageHero kicker="Partager" icon={Share2}
        title={<>Ta semaine, <Em>en une image.</Em></>}
        sub="Prête pour ta story Instagram, Snap ou Discord. Montre l'effort, pas les notes." />

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand"/>
        </div>
      ) : (
        <>
          {/* Aperçu canvas */}
          <motion.div initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.1 }}
            className="overflow-hidden rounded-[2rem] border border-line shadow-[0_30px_70px_-40px_rgba(0,0,0,.6)]">
            <canvas ref={canvasRef} className="w-full h-auto" style={{ aspectRatio:"1/1" }}/>
          </motion.div>

          {/* Stats de la semaine */}
          {weekStats && (
            <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.2 }}>
              <GlassCard className="p-5">
                <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/60">Ta semaine en chiffres</div>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {[
                    { label:"Focus",          value:`${weekStats.focusHours}h` },
                    { label:"Sessions",       value:weekStats.sessionsCount },
                    { label:"Tâches",         value:weekStats.tasksCompleted },
                    { label:"Habitudes",      value:weekStats.habitsCompleted },
                    { label:"Jours de suite", value:weekStats.streak },
                    { label:"Meilleur jour",  value:weekStats.topDay },
                  ].map((s,i) => (
                    <div key={i} className="rounded-xl border border-line bg-white/[0.03] p-3 text-center">
                      <div className={`text-lg font-bold ${i === 0 ? "text-brand" : "text-white"}`}>{s.value}</div>
                      <div className="mt-0.5 text-xs text-white/60">{s.label}</div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            </motion.div>
          )}

          {/* Boutons */}
          <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.3 }}
            className="flex gap-3 flex-wrap">
            <button onClick={handleDownload}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand py-3.5 text-sm font-bold text-on-brand shadow-[0_10px_30px_color-mix(in_srgb,var(--brand)_40%,transparent)] transition-colors hover:bg-brand-hover">
              <Download size={16}/> Télécharger l'image
            </button>
            <button onClick={handleCopy}
              className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-panel px-6 py-3.5 text-sm font-bold text-white/85 hover:text-white">
              {copied ? <><Check size={16}/> Copiée !</> : <><Copy size={16}/> Copier</>}
            </button>
          </motion.div>

          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.4 }}
            className="text-center text-xs text-white/60">
            Sur Instagram : télécharge l'image, puis ajoute-la à ta story ou publie-la en post carré.
          </motion.div>
        </>
      )}
    </div>
  )
}
