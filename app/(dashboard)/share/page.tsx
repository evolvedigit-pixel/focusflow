"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import { getProfile, getSessionName, type Profile } from "@/lib/db"
import { Download, Share2, Loader2, Copy, Check } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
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

    const PINK = "#f7b6c8", GOLD = "#e8b86b", INK = "#fbeef3"
    const SERIF = "Georgia, 'Times New Roman', serif", SANS = "'Helvetica Neue', Arial, sans-serif"

    // ── Ciel du soir (comme le décor de Kanzen) ──
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, "#160c22"); bg.addColorStop(0.55, "#2f1740"); bg.addColorStop(1, "#5a2a55")
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H)

    // Étoiles (toujours au même endroit)
    let seed = 7
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,240,248,${0.25 + rnd() * 0.6})`
      ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H * 0.7, rnd() * 1.8 + 0.4, 0, Math.PI * 2); ctx.fill()
    }

    // Lune
    const moon = ctx.createRadialGradient(860, 190, 0, 860, 190, 150)
    moon.addColorStop(0, "rgba(255,226,236,0.35)"); moon.addColorStop(1, "transparent")
    ctx.fillStyle = moon; ctx.fillRect(700, 40, 320, 320)
    ctx.fillStyle = "#f3dbe6"; ctx.beginPath(); ctx.arc(860, 190, 38, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = "#2a1538"; ctx.beginPath(); ctx.arc(876, 178, 34, 0, Math.PI * 2); ctx.fill()

    // Mont Fuji
    ctx.fillStyle = "#3d2150"
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(330, 880); ctx.lineTo(470, 790); ctx.lineTo(610, 790); ctx.lineTo(750, 880); ctx.lineTo(W, 1000); ctx.lineTo(W, H); ctx.fill()
    ctx.fillStyle = "#f6e9f0"
    ctx.beginPath(); ctx.moveTo(470, 790); ctx.lineTo(610, 790); ctx.lineTo(660, 822); ctx.lineTo(620, 812); ctx.lineTo(590, 836); ctx.lineTo(560, 812); ctx.lineTo(525, 838); ctx.lineTo(500, 812); ctx.lineTo(455, 826); ctx.lineTo(420, 822); ctx.fill()

    // ── Titre ──
    ctx.textAlign = "center"
    ctx.fillStyle = INK; ctx.font = `bold 46px ${SERIF}`
    ctx.fillText("Kanzen", W / 2, 130)
    ctx.fillStyle = "rgba(251,238,243,0.6)"; ctx.font = `22px ${SANS}`
    ctx.fillText("Ma semaine de révisions", W / 2, 172)

    // ── Nom ──
    const name = (profile as Profile & { display_name?: string | null }).display_name ?? profile.name ?? profile.full_name?.split(" ")[0] ?? "Élève"
    ctx.fillStyle = INK; ctx.font = `bold 54px ${SERIF}`
    ctx.fillText(name, W / 2, 270)

    // ── Heures de focus ──
    ctx.fillStyle = PINK; ctx.font = `bold 150px ${SERIF}`
    ctx.fillText(`${weekStats.focusHours}h`, W / 2, 445)
    ctx.fillStyle = "rgba(251,238,243,0.7)"; ctx.font = `26px ${SANS}`
    ctx.fillText("de concentration cette semaine", W / 2, 492)

    // ── 4 chiffres ──
    const stats = [
      { label: "Sessions", value: `${weekStats.sessionsCount}` },
      { label: "Tâches", value: `${weekStats.tasksCompleted}` },
      { label: "Habitudes", value: `${weekStats.habitsCompleted}` },
      { label: "Jours de suite", value: `${weekStats.streak}` },
    ]
    const statW = 210, statH = 120, gap = 24
    const startX = (W - (stats.length * statW + (stats.length - 1) * gap)) / 2
    stats.forEach((st, i) => {
      const x = startX + i * (statW + gap), y = 545
      ctx.fillStyle = "rgba(255,255,255,0.07)"; roundRect(ctx, x, y, statW, statH, 20); ctx.fill()
      ctx.strokeStyle = "rgba(247,182,200,0.25)"; ctx.lineWidth = 1.5; roundRect(ctx, x, y, statW, statH, 20); ctx.stroke()
      ctx.fillStyle = INK; ctx.font = `bold 46px ${SERIF}`; ctx.fillText(st.value, x + statW / 2, y + 62)
      ctx.fillStyle = "rgba(251,238,243,0.6)"; ctx.font = `18px ${SANS}`; ctx.fillText(st.label, x + statW / 2, y + 96)
    })

    // ── Niveau ──
    ctx.fillStyle = GOLD; ctx.font = `bold 32px ${SANS}`
    ctx.fillText(`Niveau ${profile.level}`, W / 2, 728)
    const xpPct = Math.min(profile.xp / (profile.xp_to_next_level || 500), 1)
    ctx.fillStyle = "rgba(255,255,255,0.12)"; roundRect(ctx, W / 2 - 180, 748, 360, 10, 5); ctx.fill()
    if (xpPct > 0) { ctx.fillStyle = GOLD; roundRect(ctx, W / 2 - 180, 748, Math.max(10, 360 * xpPct), 10, 5); ctx.fill() }

    // ── Pied ──
    ctx.fillStyle = "rgba(251,238,243,0.85)"; ctx.font = `22px ${SANS}`
    ctx.fillText(`Révise avec moi sur ${window.location.host}`, W / 2, 1010)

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
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Partager ma progression</h1>
        <p className="mt-1 text-sm text-white/65">Une image de ta semaine, prête pour ta story Instagram, Snap ou Discord.</p>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand"/>
        </div>
      ) : (
        <>
          {/* Aperçu canvas */}
          <motion.div initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.1 }}
            className="overflow-hidden rounded-3xl border border-line shadow-[0_24px_60px_rgba(40,10,40,0.25)]">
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
