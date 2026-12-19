"use client"

import { useEffect, useState, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { LOGO } from "@/lib/brand-svg"
import { GlassCard } from "@/components/ui/glass-card"
import { Progress } from "@/components/ui/progress"
import { AnimatedCounter } from "@/components/animated-counter"
import { getProfile, getLeague, getTotalXP, type Profile } from "@/lib/db"
import { Trophy, Flame, Clock, Zap, Target, Loader2, Edit3, Check, X, Camera, Play, CalendarCheck, Crown, Gem, Star, Award, Lock } from "lucide-react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

function getHeatmapColor(count: number) {
  if (count === 0) return "color-mix(in srgb, var(--brand) 6%, transparent)"
  if (count === 1) return "color-mix(in srgb, var(--brand) 25%, transparent)"
  if (count === 2) return "color-mix(in srgb, var(--brand) 50%, transparent)"
  if (count === 3) return "color-mix(in srgb, var(--brand) 70%, transparent)"
  return "var(--brand)"
}

type Badge = { icon: typeof Trophy; name: string; desc: string; have: number; need: number }

// Les 9 badges : débloqués en couleur, les autres grisés avec la progression
function getBadges(p: Profile | null, totalSessions: number, totalXP: number): Badge[] {
  const hours = p?.total_focus_hours ?? 0
  const bestStreak = Math.max(p?.streak ?? 0, (p as (Profile & { longest_streak?: number }) | null)?.longest_streak ?? 0)
  return [
    { icon: Play,      name: "Premier pas", desc: "1re session de focus",  have: totalSessions, need: 1 },
    { icon: Flame,     name: "Lancé·e",     desc: "10 sessions",           have: totalSessions, need: 10 },
    { icon: Zap,       name: "Machine",     desc: "50 sessions",           have: totalSessions, need: 50 },
    { icon: Clock,     name: "Concentré·e", desc: "10 h de focus",         have: hours,         need: 10 },
    { icon: Trophy,    name: "Champion·ne", desc: "50 h de focus",         have: hours,         need: 50 },
    { icon: CalendarCheck, name: "Régulier·e", desc: "3 jours de suite",   have: bestStreak,    need: 3 },
    { icon: Crown,     name: "Inarrêtable", desc: "7 jours de suite",      have: bestStreak,    need: 7 },
    { icon: Gem,       name: "Précieux·se", desc: "500 XP gagnés",         have: totalXP,       need: 500 },
    { icon: Star,      name: "Étoile",      desc: "1000 XP gagnés",        have: totalXP,       need: 1000 },
  ]
}

export default function ProfilePage() {
  const [profile, setProfile]         = useState<Profile|null>(null)
  const [monthlyData, setMonthlyData] = useState<{month:string;xp:number;hours:number}[]>([])
  const [heatmap, setHeatmap]         = useState<{date:string;count:number}[]>([])
  const [totalSessions, setTotalSessions] = useState(0)
  const [loading, setLoading]         = useState(true)

  const [displayName, setDisplayName] = useState("")
  const [bio, setBio]                 = useState("")
  const [avatarUrl, setAvatarUrl]     = useState<string|null>(null)
  const [editingName, setEditingName] = useState(false)
  const [editingBio, setEditingBio]   = useState(false)
  const [tempName, setTempName]       = useState("")
  const [tempBio, setTempBio]         = useState("")
  const [savingName, setSavingName]   = useState(false)
  const [savingBio, setSavingBio]     = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [saveMsg, setSaveMsg]         = useState("")
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const p = await getProfile()
      setProfile(p)
      const { data: extras } = await supabase.from("profiles")
        .select("bio, display_name, avatar_url, name, full_name").eq("id", user.id).single()
      const name = extras?.display_name || extras?.name || extras?.full_name ||
        user.email?.split("@")[0] || "Utilisateur"
      setDisplayName(name); setBio(extras?.bio ?? ""); setAvatarUrl(extras?.avatar_url ?? null)
      if (p) {
        const sixMonthsAgo = new Date(); sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5)
        const { data: sessions } = await supabase.from("focus_sessions")
          .select("duration, xp_earned, completed_at").eq("user_id", user.id)
          .gte("completed_at", sixMonthsAgo.toISOString())
        setTotalSessions(sessions?.length ?? 0)
        const months = ["Jan","Fév","Mar","Avr","Mai","Jun","Jul","Aoû","Sep","Oct","Nov","Déc"]
        const monthMap: Record<string,{xp:number;hours:number}> = {}
        for (let i=5; i>=0; i--) {
          const d = new Date(); d.setMonth(d.getMonth()-i)
          monthMap[months[d.getMonth()]] = {xp:0,hours:0}
        }
        for (const s of sessions??[]) {
          const m = months[new Date(s.completed_at).getMonth()]
          if (monthMap[m]) { monthMap[m].xp += s.xp_earned; monthMap[m].hours += s.duration/60 }
        }
        setMonthlyData(Object.entries(monthMap).map(([month,v]) => ({month,...v})))
        const { data: heatSessions } = await supabase.from("focus_sessions")
          .select("completed_at").eq("user_id", user.id)
          .gte("completed_at", new Date(Date.now()-84*86400000).toISOString())
        const countMap: Record<string,number> = {}
        for (const s of heatSessions??[]) {
          const d = s.completed_at.split("T")[0]; countMap[d] = (countMap[d]??0)+1
        }
        const heatmapArr = []
        for (let i=83; i>=0; i--) {
          const d = new Date(); d.setDate(d.getDate()-i)
          const key = d.toISOString().split("T")[0]
          heatmapArr.push({date:key, count:countMap[key]??0})
        }
        setHeatmap(heatmapArr)
      }
      setLoading(false)
    }
    load()
  }, [])

  async function saveName() {
    if (!tempName.trim()) return
    setSavingName(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from("profiles").update({ display_name:tempName.trim(), name:tempName.trim() }).eq("id", user.id)
      setDisplayName(tempName.trim())
    }
    setSavingName(false); setEditingName(false); flash("Nom enregistré ✓")
  }

  async function saveBio() {
    setSavingBio(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) { await supabase.from("profiles").update({ bio:tempBio.trim() }).eq("id", user.id); setBio(tempBio.trim()) }
    setSavingBio(false); setEditingBio(false); flash("Bio enregistrée ✓")
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { alert("Max 5MB"); return }
    setUploadingPhoto(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setUploadingPhoto(false); return }
    const reader = new FileReader()
    reader.onload = async (ev) => {
      const base64 = ev.target?.result as string
      await supabase.from("profiles").update({ avatar_url:base64 }).eq("id", user.id)
      setAvatarUrl(base64); setUploadingPhoto(false); flash("Photo mise à jour ✓")
    }
    reader.readAsDataURL(file)
  }

  function flash(msg: string) { setSaveMsg(msg); setTimeout(() => setSaveMsg(""), 3000) }

  if (loading) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-brand"/>
    </div>
  )

  const p          = profile
  const xpProgress = p ? (p.xp/p.xp_to_next_level)*100 : 0
  const totalHours = p?.total_focus_hours ?? 0
  const initials   = displayName.slice(0,2).toUpperCase()

  // XP cumulée (gardée par le serveur) et ligue
  const totalXP  = (p as (Profile & { total_xp?: number }) | null)?.total_xp ?? getTotalXP(p?.level??1, p?.xp??0)
  const badges   = getBadges(p, totalSessions, totalXP)
  const league   = getLeague(totalXP)
  const nextLeagueIdx = Math.min(
    (["Bronze","Argent","Or","Platine","Diamant","Expert","Champion","Élite","Maître","Grand Maître","Légendaire","Ultime"]
      .indexOf(league.name)) + 1, 11
  )
  const leaguePct = league.maxXP > 0
    ? Math.min(((totalXP - league.minXP) / (league.maxXP - league.minXP)) * 100, 100)
    : 100

  const stats = [
    { label:"Sessions totales", value:totalSessions,              icon:Target, color:"from-purple-500 to-purple-600" },
    { label:"Heures de focus",  value:Math.round(totalHours),     icon:Clock,  color:"from-cyan-500 to-cyan-600"    },
    { label:"Série en cours",   value:p?.streak??0, suffix:" j",  icon:Flame,  color:"from-orange-500 to-red-500"   },
    { label:"XP total",         value:totalXP,                    icon:Zap,    color:"from-yellow-500 to-amber-500" },
  ]

  return (
    <div className="space-y-5 relative">

      {saveMsg && (
        <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl text-sm font-medium text-white"
          style={{ background:"rgba(34,197,94,0.2)", border:"1px solid rgba(34,197,94,0.4)" }}>
          {saveMsg}
        </motion.div>
      )}

      {/* CARTE PROFIL */}
      <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }}>
        <div className="ss-on-red ss-red-bg relative isolate overflow-hidden rounded-[2rem] p-6 shadow-[0_30px_70px_-40px_rgba(212,47,11,.8)] sm:p-9">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="land-blob-a absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#ffb02e]/40 blur-3xl"/>
            <div className="land-blob-b absolute -bottom-28 right-[-4rem] h-80 w-80 rounded-full bg-[#7a1403]/45 blur-3xl"/>
            <div className="land-grain absolute inset-0"/>
            <svg viewBox="0 0 100 100" className="absolute -right-12 -top-16 h-[22rem] w-[22rem] opacity-[.12]">
              <path d={LOGO.top} fill="none" stroke="#fff" strokeWidth={LOGO.stroke} strokeLinecap="round"/>
              <path d={LOGO.bottom} fill="none" stroke="#fff" strokeWidth={LOGO.stroke} strokeLinecap="round"/>
            </svg>
          </div>

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="flex items-start gap-5">

              {/* AVATAR */}
              <div className="relative flex-shrink-0" style={{ width:96, height:96 }}>
                <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-[rgba(255,255,255,.35)] shadow-[0_18px_40px_-14px_rgba(0,0,0,.6)]"
                  style={{ background:"linear-gradient(135deg,#2a2a2e,#0b0b0c)" }}>
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover"/>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-display text-3xl font-bold text-[#fff]">{initials}</div>
                  )}
                </div>
                {uploadingPhoto && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full">
                    <Loader2 className="h-6 w-6 animate-spin text-white"/>
                  </div>
                )}
                <button aria-label="Changer la photo" onClick={() => fileRef.current?.click()}
                  className="absolute flex items-center justify-center rounded-full text-white shadow-xl"
                  style={{ background:"var(--brand)", border:"2.5px solid #09090b",
                    width:32, height:32, bottom:-4, right:-4, zIndex:30 }}>
                  <Camera size={14} aria-hidden="true"/>
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload}/>
                <div className="absolute flex items-center justify-center rounded-full font-bold text-[#121110]"
                  style={{ background:"#ffd400", border:"2px solid #fff",
                    width:28, height:28, top:-4, left:-4, zIndex:30, fontSize:11 }}>
                  {p?.level??1}
                </div>
              </div>

              <div className="flex-1">
                {/* NOM ÉDITABLE */}
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  {editingName ? (
                    <div className="flex items-center gap-2">
                      <input value={tempName} onChange={e => setTempName(e.target.value)}
                        className="text-xl font-bold rounded-lg px-3 py-1 outline-none"
                        style={{ background:"color-mix(in srgb, var(--color-white) 6%, transparent)", border:"1px solid color-mix(in srgb, var(--brand) 50%, transparent)", color:"#fff", maxWidth:200 }}
                        autoFocus onKeyDown={e => e.key==="Enter" && saveName()}/>
                      <button onClick={saveName} disabled={savingName}
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ background:"rgba(34,197,94,0.2)", color:"#4ade80" }}>
                        {savingName ? <Loader2 size={14} className="animate-spin"/> : <Check size={14}/>}
                      </button>
                      <button aria-label="Fermer" onClick={() => setEditingName(false)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ background:"color-mix(in srgb, var(--color-white) 5%, transparent)", color:"color-mix(in srgb, var(--color-white) 60%, transparent)" }}>
                        <X size={14} aria-hidden="true"/>
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => { setTempName(displayName); setEditingName(true) }}
                      className="flex items-center gap-2 group text-left">
                      <h1 className="font-display text-3xl font-bold tracking-[-0.04em] text-[#fff] sm:text-4xl">{displayName}</h1>
                      <Edit3 size={14} className="opacity-0 group-hover:opacity-100 transition-opacity text-white/55"/>
                    </button>
                  )}
                </div>

                {/* BADGE LIGUE */}
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <motion.div
                    initial={{ scale:0.8, opacity:0 }} animate={{ scale:1, opacity:1 }}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold"
                    style={{ background:`color-mix(in srgb, ${league.color} 14%, transparent)`, border:`1px solid color-mix(in srgb, ${league.color} 45%, transparent)`, color:"var(--ink)" }}>
                    {league.emoji} {league.name}
                  </motion.div>
                  <span className="text-xs text-white/55">{totalXP.toLocaleString("fr-FR")} XP total</span>
                </div>

                <p className="text-muted-foreground text-sm mb-3">
                  Membre depuis{" "}
                  {p?.joined_date
                    ? new Date(p.joined_date).toLocaleDateString("fr-FR",{month:"long",year:"numeric"})
                    : "—"}
                </p>

                {/* BIO ÉDITABLE */}
                {editingBio ? (
                  <div className="flex items-center gap-2">
                    <input value={tempBio} onChange={e => setTempBio(e.target.value)}
                      className="flex-1 text-sm rounded-lg px-3 py-1.5 outline-none"
                      style={{ background:"color-mix(in srgb, var(--color-white) 5%, transparent)", border:"1px solid color-mix(in srgb, var(--brand) 40%, transparent)", color:"#fff" }}
                      placeholder="Décris-toi en une phrase..." autoFocus
                      onKeyDown={e => e.key==="Enter" && saveBio()}/>
                    <button onClick={saveBio} disabled={savingBio}
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ background:"rgba(34,197,94,0.2)", color:"#4ade80" }}>
                      {savingBio ? <Loader2 size={14} className="animate-spin"/> : <Check size={14}/>}
                    </button>
                    <button aria-label="Fermer" onClick={() => setEditingBio(false)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center"
                      style={{ background:"color-mix(in srgb, var(--color-white) 5%, transparent)", color:"color-mix(in srgb, var(--color-white) 60%, transparent)" }}>
                      <X size={14} aria-hidden="true"/>
                    </button>
                  </div>
                ) : (
                  <button type="button" className="flex items-center gap-2 group text-left"
                    onClick={() => { setTempBio(bio); setEditingBio(true) }} aria-label={bio ? "Modifier ma bio" : "Ajouter une bio"}>
                    <span className="text-sm text-ink-2">
                      {bio || "Clique pour ajouter une bio..."}
                    </span>
                    <Edit3 size={12} aria-hidden className="text-ink-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"/>
                  </button>
                )}
              </div>
            </div>

            {/* XP + LIGUE PROGRESSION */}
            <div className="sm:ml-auto flex w-full flex-col items-end gap-3 sm:w-72">

              {/* Progression ligue */}
              <div className="w-full rounded-xl px-4 py-3"
                style={{ background:`${league.color}10`, border:`1px solid ${league.color}25` }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-ink">
                    {league.emoji} {league.name}
                  </div>
                  <span className="text-xs text-white/55">
                    {league.name === "Ultime" ? "MAX" : `${(league.maxXP - totalXP).toLocaleString("fr-FR")} XP restants`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background:"color-mix(in srgb, var(--color-white) 6%, transparent)" }}
                  role="progressbar" aria-label={`Progression vers la ligue suivante`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(leaguePct)}>
                  <motion.div className="h-full rounded-full"
                    style={{ background: "var(--gold)" }}
                    initial={{ width:0 }} animate={{ width:`${leaguePct}%` }} transition={{ duration:1 }}/>
                </div>
                <div className="text-xs text-white/55 mt-1 text-right">
                  {totalXP.toLocaleString("fr-FR")} / {league.maxXP.toLocaleString("fr-FR")} XP
                </div>
              </div>

              {/* XP niveau */}
              <div className="w-full">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-muted-foreground">Niveau {p?.level??1} → {(p?.level??1)+1}</span>
                  <span className="text-xs font-medium">{p?.xp?.toLocaleString("fr-FR")} / {p?.xp_to_next_level?.toLocaleString("fr-FR")} XP</span>
                </div>
                <Progress value={xpProgress} className="h-2 bg-[rgba(255,255,255,.2)] [&>[data-slot=progress-indicator]]:bg-[linear-gradient(90deg,#ffe14d,#ffb02e)]" aria-label="Progression vers le niveau suivant"/>
                <p className="mt-1 text-xs text-muted-foreground text-right">{Math.round(xpProgress)}% vers le niveau {(p?.level??1)+1}</p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat,i) => (
          <motion.div key={stat.label} initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1+i*0.05 }}>
            <GlassCard className="p-5 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#ff8a2a,#d42f0b)] shadow-[0_10px_22px_-12px_rgba(212,47,11,.8)]">
                <stat.icon className="h-5 w-5 text-[#fff]"/>
              </div>
              <p className="font-display text-3xl font-bold tracking-[-0.03em]">
                <AnimatedCounter value={stat.value}/>{(stat as any).suffix??""}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </GlassCard>
          </motion.div>
        ))}
      </div>

      {/* Badges */}
      <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.2 }}>
        <GlassCard className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <Award className="h-5 w-5 text-gold" />
            <h2 className="font-semibold">Badges</h2>
            <span className="ml-auto rounded-full px-2 py-0.5 text-xs"
              style={{ background:"color-mix(in srgb, var(--brand) 10%, transparent)", color:"var(--brand)", border:"1px solid color-mix(in srgb, var(--brand) 20%, transparent)" }}>
              {badges.filter(b => b.have >= b.need).length} / {badges.length}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {badges.map((badge, i) => {
              const ok = badge.have >= badge.need
              const Icon = ok ? badge.icon : Lock
              return (
                <div key={i} title={badge.desc}
                  className={cn("flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center",
                    ok ? "border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-[color-mix(in_srgb,var(--gold)_8%,transparent)]" : "border-dashed border-line")}>
                  <span className={cn("flex h-10 w-10 items-center justify-center rounded-full",
                    ok ? "bg-[color-mix(in_srgb,var(--gold)_18%,transparent)] text-gold" : "bg-white/[0.04] text-white/40")}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className={cn("text-xs font-semibold", ok ? "text-white/90" : "text-white/60")}>{badge.name}</span>
                  <span className="text-xs text-white/55">
                    {ok ? badge.desc : `${badge.desc} · ${Math.min(Math.floor(badge.have), badge.need)}/${badge.need}`}
                  </span>
                </div>
              )
            })}
          </div>
        </GlassCard>
      </motion.div>

      {/* Progression mensuelle */}
      <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.3 }}>
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="h-5 w-5 text-yellow-400"/>
            <h2 className="font-semibold">Progression mensuelle</h2>
          </div>
          {monthlyData.every(d => d.xp===0) ? (
            <div className="flex h-40 items-center justify-center text-muted-foreground text-sm">
              Termine des sessions de focus pour voir tes progrès.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,110,128,0.18)"/>
                <XAxis dataKey="month" stroke="#8a7f8f" fontSize={12}/>
                <YAxis stroke="#8a7f8f" fontSize={12}/>
                <Tooltip contentStyle={{ background:"rgba(0,0,0,0.8)", border:"1px solid color-mix(in srgb, var(--color-white) 10%, transparent)", borderRadius:"8px" }}/>
                <defs><linearGradient id="xp-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff8a2a"/><stop offset="1" stopColor="#c4280a"/></linearGradient></defs>
                <Bar dataKey="xp" fill="url(#xp-bar)" radius={[10,10,0,0]} name="XP"/>
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" style={{ stopColor:"var(--brand)" }}/>
                    <stop offset="100%" style={{ stopColor:"var(--gold)" }}/>
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          )}
        </GlassCard>
      </motion.div>

      {/* Heatmap */}
      <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.35 }}>
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Target className="h-5 w-5 text-cyan-400"/>
            <h2 className="font-semibold">Carte d'activité — 84 jours</h2>
          </div>
          <div className="grid gap-1" style={{ gridTemplateColumns:"repeat(12,1fr)" }}>
            {heatmap.map(item => (
              <div key={item.date}
                className="aspect-square rounded-sm cursor-default transition-all hover:scale-110"
                style={{ background:getHeatmapColor(item.count), border:"1px solid color-mix(in srgb, var(--color-white) 4%, transparent)" }}
                title={`${item.date} : ${item.count} session${item.count!==1?"s":""}`}/>
            ))}
          </div>
          <div className="flex items-center gap-2 mt-3">
            <span className="text-xs text-muted-foreground">Moins</span>
            {[0,1,2,3,4].map(n => (
              <div key={n} className="h-3 w-3 rounded-sm" style={{ background:getHeatmapColor(n) }}/>
            ))}
            <span className="text-xs text-muted-foreground">Plus</span>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  )
}
