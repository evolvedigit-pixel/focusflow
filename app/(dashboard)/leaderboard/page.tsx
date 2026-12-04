"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { GlassCard } from "@/components/ui/glass-card"
import { Trophy, Flame, Clock, Crown, Medal, Award, Loader2, Zap, Gem, Timer } from "lucide-react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { getLeague, getTotalXP } from "@/lib/db"

type LeaderUser = {
  id: string
  name: string | null
  full_name: string | null
  display_name: string | null
  avatar_url: string | null
  level: number
  xp: number
  streak: number
  total_focus_hours: number
  sessions_completed: number
}

function UserAvatar({ user, size=36 }: { user: LeaderUser; size?: number }) {
  const name = user.display_name ?? user.name ?? user.full_name ?? "?"
  const initials = name.slice(0,2).toUpperCase()
  // Si la photo ne se charge pas (lien expiré, image supprimée), on affiche les initiales
  const [broken, setBroken] = useState(false)
  if (user.avatar_url && !broken) {
    return (
      <img src={user.avatar_url} alt="" onError={() => setBroken(true)}
        className="rounded-full object-cover flex-shrink-0"
        style={{ width:size, height:size }}/>
    )
  }
  return (
    <div className="flex items-center justify-center rounded-full flex-shrink-0 font-bold text-white"
      style={{ width:size, height:size, fontSize:size*0.3,
        background:"color-mix(in srgb, var(--brand) 35%, transparent)",
        border:"1px solid color-mix(in srgb, var(--brand) 20%, transparent)" }}>
      {initials}
    </div>
  )
}

function getRankStyle(rank: number) {
  if (rank===1) return { gradient:"from-yellow-400 to-amber-500",  icon:Crown,  shadow:"rgba(251,191,36,0.4)" }
  if (rank===2) return { gradient:"from-gray-300 to-gray-400",     icon:Medal,  shadow:"rgba(209,213,219,0.3)" }
  if (rank===3) return { gradient:"from-amber-600 to-orange-600",  icon:Award,  shadow:"rgba(217,119,6,0.3)"  }
  return null
}

export default function LeaderboardPage() {
  const [users, setUsers]           = useState<LeaderUser[]>([])
  const [currentUserId, setCurrentUserId] = useState<string|null>(null)
  const [loading, setLoading]       = useState(true)
  const [tab, setTab]               = useState<"xp"|"heures"|"streak">("xp")

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      setCurrentUserId(user?.id ?? null)
      const { data } = await supabase.from("profiles")
        .select("id, name, full_name, display_name, avatar_url, level, xp, streak, total_focus_hours, sessions_completed")
        .order("xp", { ascending:false }).limit(20)
      setUsers(data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const sorted = [...users].sort((a,b) => {
    if (tab==="xp")     return b.xp - a.xp
    if (tab==="heures") return b.total_focus_hours - a.total_focus_hours
    return b.streak - a.streak
  })

  const myRank   = sorted.findIndex(u => u.id===currentUserId) + 1
  const me       = users.find(u => u.id===currentUserId)

  const totalXP    = users.reduce((a,u) => a+u.xp, 0)
  const totalHours = Math.round(users.reduce((a,u) => a+u.total_focus_hours, 0))
  const topStreak  = Math.max(...users.map(u => u.streak), 0)

  function userName(u: LeaderUser) {
    return u.display_name ?? u.name ?? u.full_name ?? "Anonyme"
  }

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }}>
        <h1 className="text-2xl font-bold sm:text-3xl">Classement</h1>
        <p className="text-muted-foreground mt-1">Meilleurs joueurs par XP · Focus · Série</p>
      </motion.div>

      {/* Stats globales */}
      <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.05 }}
        className="grid grid-cols-3 gap-3">
        {[
          { label:"XP total communauté", value:totalXP.toLocaleString(), icon:Gem, color:"var(--brand)" },
          { label:"Heures de focus",     value:`${totalHours}h`,         icon:Timer, color:"var(--brand)" },
          { label:"Meilleure série",     value:`${topStreak}j`,          icon:Flame, color:"var(--gold)" },
        ].map((s,i) => (
          <motion.div key={i} initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.08+i*0.04 }}>
            <GlassCard className="p-4 text-center">
              <s.icon className="mx-auto mb-1 h-5 w-5" style={{ color: s.color }} />
              <div className="font-black text-lg" style={{ color:s.color, fontFamily:"var(--font-display)" }}>{s.value}</div>
              <div className="text-xs text-white/55 mt-0.5">{s.label}</div>
            </GlassCard>
          </motion.div>
        ))}
      </motion.div>

      {/* Mon rang */}
      {myRank > 0 && me && (
        <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1 }}>
          <GlassCard className="p-5 relative overflow-hidden" glow="purple">
            <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-violet-500/10 blur-3xl pointer-events-none"/>
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-full text-2xl font-black text-white"
                  style={{ background:"var(--brand)", boxShadow:"0 0 20px color-mix(in srgb, var(--brand) 40%, transparent)" }}>
                  #{myRank}
                </div>
                <div className="flex items-center gap-2">
                  <UserAvatar user={me} size={40}/>
                  <div>
                    <div className="font-bold text-white">{userName(me)}</div>
                    {(() => { const lg = getLeague(getTotalXP(me.level, me.xp)); return (
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                          style={{ background:`${lg.color}20`, color:lg.color, border:`1px solid ${lg.color}30` }}>
                          {lg.emoji} {lg.name}
                        </span>
                      </div>
                    )})()}
  
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 ml-auto flex-wrap">
                {[
                  { label:"XP",     value:me.xp.toLocaleString(),                icon:Zap,   color:"var(--brand)" },
                  { label:"Heures", value:`${Math.round(me.total_focus_hours)}h`, icon:Clock, color:"#06b6d4" },
                  { label:"Série",  value:`${me.streak}j`,                        icon:Flame, color:"#f97316" },
                ].map((s,i) => (
                  <div key={i} className="text-center">
                    <div className="flex items-center gap-1 justify-center mb-0.5">
                      <s.icon size={12} style={{ color:s.color }}/>
                      <span className="text-xs text-white/65">{s.label}</span>
                    </div>
                    <div className="font-bold text-white text-sm">{s.value}</div>
                  </div>
                ))}
              </div>
            </div>
            {myRank > 1 && sorted[myRank-2] && (
              <div className="mt-4 rounded-xl px-3 py-2.5"
                style={{ background:"color-mix(in srgb, var(--brand) 8%, transparent)", border:"1px solid color-mix(in srgb, var(--brand) 15%, transparent)" }}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-white/65">Vers le rang #{myRank-1}</span>
                  <span className="text-xs font-semibold" style={{ color:"var(--brand)" }}>
                    {tab==="xp" ? `${(sorted[myRank-2].xp-(me?.xp??0)).toLocaleString()} XP manquants`
                     : tab==="heures" ? `${Math.round(sorted[myRank-2].total_focus_hours-(me?.total_focus_hours??0))}h manquantes`
                     : `${sorted[myRank-2].streak-(me?.streak??0)}j manquants`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background:"color-mix(in srgb, var(--brand) 10%, transparent)" }}>
                  <motion.div className="h-full rounded-full"
                    style={{ background:"linear-gradient(90deg,#7c3aed,#a855f7)" }}
                    initial={{ width:0 }}
                    animate={{ width:`${Math.min(
                      tab==="xp" ? ((me?.xp??0)/sorted[myRank-2].xp)*100
                      : tab==="heures" ? ((me?.total_focus_hours??0)/sorted[myRank-2].total_focus_hours)*100
                      : ((me?.streak??0)/sorted[myRank-2].streak)*100
                    ,100)}%` }}
                    transition={{ duration:1 }}/>
                </div>
              </div>
            )}
            {myRank===1 && (
              <div className="mt-3 text-center text-sm font-semibold" style={{ color:"#fbbf24" }}>
                Tu es en tête du classement !
              </div>
            )}
          </GlassCard>
        </motion.div>
      )}

      {/* Onglets */}
      <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.15 }} className="flex gap-2">
        {[
          { id:"xp",     label:"XP",          icon:Zap   },
          { id:"heures", label:"Heures focus", icon:Clock },
          { id:"streak", label:"Série",        icon:Flame },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id as typeof tab)}
            className={cn("flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all",
              tab===t.id
                ? "bg-brand hover:bg-brand-hover text-on-brand shadow-lg shadow-violet-900/40"
                : "bg-white/[0.03] text-white/65 border border-white/[0.07] hover:text-on-brand hover:bg-white/[0.06]")}>
            <t.icon className="h-3.5 w-3.5"/>{t.label}
          </button>
        ))}
      </motion.div>

      {/* Top 3 */}
      {!loading && sorted.length >= 3 && (
        <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.18 }}
          className="grid grid-cols-3 gap-3">
          {[sorted[1], sorted[0], sorted[2]].map((user, i) => {
            const realRank  = i===0 ? 2 : i===1 ? 1 : 3
            const rankStyle = getRankStyle(realRank)!
            const isMe      = user.id===currentUserId
            return (
              <motion.div key={user.id}
                initial={{ opacity:0, y:realRank===1?-10:10 }} animate={{ opacity:1, y:0 }}
                transition={{ delay:0.2+i*0.05 }}
                className={cn("rounded-2xl p-4 text-center relative overflow-hidden", isMe && "ring-2 ring-violet-500/50")}
                style={{ background:"color-mix(in srgb, var(--color-white) 2%, transparent)", border:"1px solid color-mix(in srgb, var(--color-white) 7%, transparent)", marginTop:realRank===1?0:16 }}>
                <div className="absolute inset-0 pointer-events-none"
                  style={{ background:`radial-gradient(ellipse at 50% 0%,${rankStyle.shadow}15,transparent 70%)` }}/>
                <div className={cn("mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br", rankStyle.gradient)}
                  style={{ boxShadow:`0 4px 16px ${rankStyle.shadow}` }}>
                  <rankStyle.icon className="h-5 w-5 text-white"/>
                </div>
                {/* Avatar */}
                <div className="flex justify-center mb-2">
                  <UserAvatar user={user} size={48}/>
                </div>
                <div className="font-bold text-white text-sm truncate">{userName(user)}</div>
                {(() => { const lg = getLeague(getTotalXP(user.level, user.xp)); return (
                  <div className="text-xs mt-0.5 mb-1 font-bold" style={{ color:lg.color }}>
                    {lg.emoji} {lg.name}
                  </div>
                )})()}
                {isMe && <div className="text-xs text-violet-400 font-semibold">Toi</div>}

                <div className="font-black text-white" style={{ fontFamily:"var(--font-display)", fontSize:18 }}>
                  {tab==="xp" ? `${user.xp.toLocaleString()} XP`
                   : tab==="heures" ? `${Math.round(user.total_focus_hours)}h`
                   : `${user.streak}j`}
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      )}

      {/* Liste complète */}
      <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.2 }}>
        <GlassCard className="p-6">
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-purple-400"/>
            </div>
          ) : sorted.length===0 ? (
            <div className="flex h-48 items-center justify-center text-muted-foreground text-sm">
              Aucun utilisateur. Soyez le premier à gagner des XP !
            </div>
          ) : (
            <div className="space-y-2">
              {sorted.map((user, index) => {
                const rank      = index + 1
                const isMe      = user.id===currentUserId
                const rankStyle = getRankStyle(rank)

                return (
                  <motion.div key={user.id}
                    initial={{ opacity:0, x:-20 }} animate={{ opacity:1, x:0 }} transition={{ delay:index*0.03 }}
                    className={cn("flex items-center gap-4 rounded-xl px-4 py-3.5 transition-all",
                      isMe ? "border border-purple-500/20" : "hover:bg-white/[0.03]")}
                    style={isMe ? { background:"linear-gradient(90deg,color-mix(in srgb, var(--brand) 8%, transparent),rgba(99,102,241,0.05))" } : { background:"color-mix(in srgb, var(--color-white) 1%, transparent)" }}>

                    {/* Rang */}
                    {rankStyle ? (
                      <div className={cn("flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br", rankStyle.gradient)}
                        style={{ boxShadow:`0 4px 12px ${rankStyle.shadow}` }}>
                        <rankStyle.icon className="h-4 w-4 text-white"/>
                      </div>
                    ) : (
                      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold text-white/50"
                        style={{ background:"color-mix(in srgb, var(--color-white) 5%, transparent)" }}>
                        {rank}
                      </div>
                    )}

                    {/* Avatar */}
                    <UserAvatar user={user} size={36}/>

                    {/* Infos */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium truncate text-sm text-white/90">{userName(user)}</p>
                        {isMe && <span className="text-xs text-purple-400 font-semibold flex-shrink-0">Toi</span>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(() => { const lg = getLeague(getTotalXP(user.level, user.xp)); return (
                          <span className="text-xs font-bold px-1.5 py-0.5 rounded-full"
                            style={{ background:`${lg.color}20`, color:lg.color, border:`1px solid ${lg.color}30` }}>
                            {lg.emoji} {lg.name}
                          </span>
                        )})()}
                        <span className="text-xs text-white/55">Niv. {user.level}</span>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="hidden sm:flex items-center gap-4 text-xs text-white/55">
                      <div className="flex items-center gap-1">
                        <Flame className="h-3.5 w-3.5 text-orange-400"/>
                        <span>{user.streak}j</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-cyan-400"/>
                        <span>{Math.round(user.total_focus_hours)}h</span>
                      </div>
                    </div>

                    {/* Valeur */}
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-sm text-white">
                        {tab==="xp" ? user.xp.toLocaleString()
                         : tab==="heures" ? `${Math.round(user.total_focus_hours)}h`
                         : `${user.streak}j`}
                      </p>
                      <p className="text-xs text-white/55">
                        {tab==="xp"?"XP":tab==="heures"?"focus":"série"}
                      </p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </GlassCard>
      </motion.div>
    </div>
  )
}
