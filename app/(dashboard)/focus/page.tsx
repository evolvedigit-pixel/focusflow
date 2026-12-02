"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { GlassCard } from "@/components/ui/glass-card"
import { Button } from "@/components/ui/button"
import { sessionTypes, createFocusSession } from "@/lib/db"
import { getStudyProfile, rememberSubject as rememberSubjectInDb } from "@/lib/study"
import { useFocusTimer, breakMinutesFor, type TimerState } from "@/hooks/use-focus-timer"
import { toggleAmbientSound, stopAllSounds, setAmbientVolume, type AmbientSound } from "@/lib/ambient-sounds"
import {
  Play, Pause, RotateCcw, Maximize2, Minimize2,
  Volume2, VolumeX, Zap, Clock, Target, Edit3, Palette, Bell, BellOff,
} from "lucide-react"
import { cn } from "@/lib/utils"

const BG_THEMES = [
  { id:"pink",    label:"Rose",           style:{ background:"radial-gradient(ellipse at center, #f9a8d4 0%, #fce7f3 50%, #fbcfe8 100%)" } },
  { id:"black",   label:"Noir",           style:{ background:"linear-gradient(135deg, #000000 0%, #4a4a4a 100%)" } },
  { id:"nature",  label:"Nature",         style:{ background:"linear-gradient(135deg, #7ed957 0%, #d4f57a 100%)" } },
  { id:"ocean",   label:"Océan",          style:{ background:"linear-gradient(135deg, #4dd9e0 0%, #0033cc 100%)" } },
  { id:"sunset",  label:"Coucher soleil", style:{ background:"linear-gradient(135deg, #5b7fff 0%, #c45bff 50%, #ff6bb5 100%)" } },
  { id:"night",   label:"Nuit",           style:{ background:"linear-gradient(135deg, #000000 0%, #2200cc 100%)" } },
]

const AMBIENT_SOUNDS = [
  { id:"rain"   as AmbientSound, label:"Pluie",    emoji:"🌧️" },
  { id:"forest" as AmbientSound, label:"Forêt",    emoji:"🌲" },
  { id:"ocean"  as AmbientSound, label:"Océan",    emoji:"🌊" },
  { id:"fire"   as AmbientSound, label:"Feu",      emoji:"🔥" },
  { id:"night"  as AmbientSound, label:"Nuit",     emoji:"🌙" },
]

function playCompletionSound() {
  try {
    const ctx   = new (window.AudioContext || (window as any).webkitAudioContext)()
    const notes = [523.25, 659.25, 783.99, 1046.50]
    const times = [0, 0.18, 0.36, 0.54]
    notes.forEach((freq, i) => {
      const osc  = ctx.createOscillator()
      const gain = ctx.createGain()
      const t    = ctx.currentTime + times[i]
      osc.connect(gain); gain.connect(ctx.destination)
      osc.type = "sine"; osc.frequency.setValueAtTime(freq, t)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.22, t + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7)
      osc.start(t); osc.stop(t + 0.75)
    })
    const ding  = ctx.createOscillator()
    const dGain = ctx.createGain()
    ding.connect(dGain); dGain.connect(ctx.destination)
    ding.type = "sine"; ding.frequency.setValueAtTime(1318.5, ctx.currentTime + 1.1)
    dGain.gain.setValueAtTime(0, ctx.currentTime + 1.1)
    dGain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 1.14)
    dGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.2)
    ding.start(ctx.currentTime + 1.1); ding.stop(ctx.currentTime + 2.3)
  } catch {}
}

export default function FocusPage() {
  const [selected, setSelected]           = useState(sessionTypes[0])
  const [customDuration, setCustomDuration] = useState(60)
  const [isFullscreen, setIsFullscreen]   = useState(false)
  const [notifEnabled, setNotifEnabled]   = useState(true)
  const [autoBreak, setAutoBreak]         = useState(true)
  const [todayStats, setTodayStats]       = useState({ sessions:0, xp:0, minutes:0 })
  const [lastXp, setLastXp]               = useState<number | null>(null)
  const [subjects, setSubjects]           = useState<string[]>([])
  const [bgTheme, setBgTheme]             = useState(BG_THEMES.find(t => t.id === "night") ?? BG_THEMES[0])
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showModeChoice, setShowModeChoice]   = useState(false)
  const [justFinished, setJustFinished]       = useState<null | "focus" | "break">(null)
  const [activeSound, setActiveSound]         = useState<AmbientSound>(null)
  const [volume, setVolume]                   = useState(0.4)
  const modeChoiceTimeout = useRef<NodeJS.Timeout | undefined>(undefined)

  const isCreative     = selected.id === "creative"
  const activeDuration = isCreative ? customDuration : selected.duration

  // Valeurs lues au moment où une phase se termine
  const prefs = useRef({ autoBreak, notifEnabled, activeDuration })
  prefs.current = { autoBreak, notifEnabled, activeDuration }

  const timer = useFocusTimer({ total: activeDuration * 60, type: selected.id }, handlePhaseEnd)
  const { state, running: isRunning, timeLeft } = timer
  const isBreak   = state.phase === "break"
  const totalTime = state.total || 1
  const progress  = ((totalTime - timeLeft) / totalTime) * 100
  const hasStarted = isRunning || (state.remaining > 0 && state.remaining < state.total)
  const circumference  = 2 * Math.PI * 140

  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2,"0")}:${String(s % 60).padStart(2,"0")}`

  function notify(title: string, body: string) {
    if (!prefs.current.notifEnabled) return
    playCompletionSound()
    if ("Notification" in window && Notification.permission === "granted") {
      try { new Notification(title, { body, icon:"/apple-icon" }) } catch {}
    }
  }

  function handlePhaseEnd(ended: TimerState) {
    if (ended.phase === "focus") {
      const minutes = Math.round(ended.total / 60)
      const cycle   = ended.cycle + 1
      notify("🎉 Session terminée !", `${minutes} min de focus${ended.subject ? ` en ${ended.subject}` : ""}. Bien joué !`)
      setLastXp(null)
      setJustFinished("focus")
      setTimeout(() => setJustFinished(null), 3500)
      createFocusSession({ session_type: ended.type, duration: minutes, subject: ended.subject })
        .then(r => {
          if (!r) return
          setLastXp(r.xpEarned)
          setTodayStats(p => ({ sessions:p.sessions+1, xp:p.xp+r.xpEarned, minutes:p.minutes+minutes }))
        })
      if (prefs.current.autoBreak) {
        timer.setPhase("break", breakMinutesFor(minutes, cycle) * 60, { cycle }, true)
      } else {
        timer.setPhase("focus", ended.total, { cycle })
      }
    } else {
      notify("⏰ Pause terminée", "Prêt pour la prochaine session ?")
      setJustFinished("break")
      setTimeout(() => setJustFinished(null), 3500)
      timer.setPhase("focus", prefs.current.activeDuration * 60)
    }
  }

  useEffect(() => () => stopAllSounds(), [])

  // Préférences locales (pauses auto, matières déjà utilisées)
  useEffect(() => {
    try {
      const ab = localStorage.getItem("ff-auto-break")
      if (ab !== null) setAutoBreak(ab === "1")
    } catch {}
  }, [])
  useEffect(() => { try { localStorage.setItem("ff-auto-break", autoBreak ? "1" : "0") } catch {} }, [autoBreak])
  useEffect(() => { getStudyProfile().then(p => { if (p) setSubjects(p.subjects) }) }, [])

  function rememberSubject(subject: string) {
    rememberSubjectInDb(subject, subjects).then(setSubjects).catch(() => {})
  }


  // Après rechargement : remettre le bon type de session
  useEffect(() => {
    if (!timer.restored) return
    const t = sessionTypes.find(s => s.id === state.type)
    if (t) {
      setSelected(t)
      if (t.id === "creative" && state.phase === "focus") setCustomDuration(Math.round(state.total / 60))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer.restored])

  // Temps restant dans le titre de l'onglet
  useEffect(() => {
    if (!hasStarted) return
    const original = document.title
    document.title = `${fmt(timeLeft)} · ${isBreak ? "Pause" : "Focus"} — Kanzen`
    return () => { document.title = original }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, hasStarted, isBreak])

  // Charger les sessions du jour au démarrage
  useEffect(() => {
    async function loadTodaySessions() {
      const supabase = (await import("@/lib/supabase/client")).createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const todayStart = new Date(); todayStart.setHours(0,0,0,0)
      const { data } = await supabase
        .from("focus_sessions").select("duration, xp_earned")
        .eq("user_id", user.id).gte("completed_at", todayStart.toISOString())
      if (data && data.length > 0) {
        setTodayStats({
          sessions: data.length,
          xp: data.reduce((a:number,s:any) => a+(s.xp_earned||0), 0),
          minutes: data.reduce((a:number,s:any) => a+(s.duration||0), 0),
        })
      }
    }
    loadTodaySessions()
  }, [])

  const handleReset = useCallback(() => {
    timer.setPhase("focus", activeDuration * 60)
    setJustFinished(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDuration])

  const handleSelectSession = (s: typeof sessionTypes[0]) => {
    setSelected(s)
    timer.setPhase("focus", (s.id==="creative" ? customDuration : s.duration) * 60, { type: s.id })
    setShowModeChoice(false)
    setJustFinished(null)
  }

  const beginRun = () => { if (state.subject) rememberSubject(state.subject); timer.start() }
  const startHere = () => { setShowModeChoice(false); beginRun() }
  const startFullscreen = () => {
    setShowModeChoice(false); beginRun()
    if (!document.fullscreenElement) document.documentElement.requestFullscreen()
  }
  const toggleRun = () => (isRunning ? timer.pause() : beginRun())

  const handlePlayClick = () => {
    if (isRunning) { timer.pause(); return }
    if (hasStarted || isBreak) { beginRun(); return }
    clearTimeout(modeChoiceTimeout.current)
    setShowModeChoice(true)
    modeChoiceTimeout.current = setTimeout(() => setShowModeChoice(false), 4000)
  }

  const skipBreak = () => timer.setPhase("focus", activeDuration * 60)

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen()
    else document.exitFullscreen()
  }

  function handleSoundToggle(sound: AmbientSound) {
    const result = toggleAmbientSound(sound, volume)
    setActiveSound(result)
  }

  function handleVolumeChange(v: number) {
    setVolume(v)
    setAmbientVolume(v)
  }

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission()
    }
  }, [])

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  const phaseLabel = isBreak ? "Pause" : `Session ${selected.name}`
  const finishedText = justFinished === "break" ? "Pause terminée !" : "Session terminée !"
  const finishedSub  = justFinished === "break" ? "On repart ?" : lastXp !== null ? `+${lastXp} XP gagnés` : "Enregistrement…"

  // ── MODE PLEIN ÉCRAN ──────────────────────────────────────────────────────
  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center transition-all duration-700" style={bgTheme.style}>


        <AnimatePresence>
          {justFinished && (
            <motion.div initial={{ opacity:0, scale:0.8 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0 }}
              className="absolute inset-0 flex flex-col items-center justify-center z-20"
              style={{ background:"rgba(0,0,0,0.5)", backdropFilter:"blur(4px)" }}>
              <motion.div animate={{ scale:[1,1.15,1] }} transition={{ duration:0.6, repeat:2 }} className="text-8xl mb-4">🎉</motion.div>
              <div className="text-4xl font-black text-white mb-2" style={{ fontFamily:"var(--font-display)" }}>{finishedText}</div>
              <div className="text-white/60 text-lg">{finishedSub}</div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative flex flex-col items-center gap-8 z-10">
          <div className="relative flex items-center justify-center" style={{ width:340, height:340 }}>
            <svg width="340" height="340" style={{ transform:"rotate(-90deg)", position:"absolute" }}>
              <circle cx="170" cy="170" r="155" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3"/>
              <motion.circle cx="170" cy="170" r="155" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="3" strokeLinecap="round"
                strokeDasharray={2*Math.PI*155}
                animate={{ strokeDashoffset: 2*Math.PI*155*(1-progress/100) }} transition={{ duration:0.5 }}/>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <motion.div key={timeLeft} initial={{ scale:1.02 }} animate={{ scale:1 }}
                className="font-black text-white tracking-tight select-none"
                style={{ fontSize:88, fontFamily:"var(--font-display)", lineHeight:1, textShadow:"0 0 60px color-mix(in srgb, var(--color-white) 30%, transparent)" }}>
                {fmt(timeLeft)}
              </motion.div>
              <div className="mt-3 text-sm font-medium uppercase tracking-widest" style={{ color:"color-mix(in srgb, var(--color-white) 40%, transparent)" }}>
                {phaseLabel}{state.subject && !isBreak ? ` · ${state.subject}` : ""}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <button onClick={handleReset}
              className="w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-110"
              style={{ background:"color-mix(in srgb, var(--color-white) 8%, transparent)", border:"1px solid color-mix(in srgb, var(--color-white) 15%, transparent)", color:"color-mix(in srgb, var(--color-white) 70%, transparent)" }}>
              <RotateCcw size={20}/>
            </button>
            <motion.button onClick={toggleRun}
              whileHover={{ scale:1.08 }} whileTap={{ scale:0.95 }}
              className="w-24 h-24 rounded-full flex items-center justify-center text-white"
              style={{ background:"color-mix(in srgb, var(--color-white) 20%, transparent)", border:"1px solid color-mix(in srgb, var(--color-white) 40%, transparent)", boxShadow:"0 0 60px color-mix(in srgb, var(--color-white) 20%, transparent)" }}>
              {isRunning ? <Pause size={36}/> : <Play size={36} style={{ marginLeft:4 }}/>}
            </motion.button>
            <button onClick={toggleFullscreen}
              className="w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-110"
              style={{ background:"color-mix(in srgb, var(--color-white) 8%, transparent)", border:"1px solid color-mix(in srgb, var(--color-white) 15%, transparent)", color:"color-mix(in srgb, var(--color-white) 70%, transparent)" }}>
              <Minimize2 size={20}/>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {AMBIENT_SOUNDS.map(s => (
              <motion.button key={s.id} whileHover={{ scale:1.1 }} whileTap={{ scale:0.9 }}
                onClick={() => handleSoundToggle(s.id)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all"
                style={{
                  background: activeSound===s.id ? "color-mix(in srgb, var(--color-white) 20%, transparent)" : "color-mix(in srgb, var(--color-white) 6%, transparent)",
                  border:     activeSound===s.id ? "1px solid color-mix(in srgb, var(--color-white) 40%, transparent)" : "1px solid color-mix(in srgb, var(--color-white) 12%, transparent)",
                  color:      activeSound===s.id ? "#fff" : "color-mix(in srgb, var(--color-white) 50%, transparent)",
                }}>
                {s.emoji} {s.label}
                {activeSound===s.id && <span className="ml-1 animate-pulse">▶</span>}
              </motion.button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {BG_THEMES.map(theme => (
              <button key={theme.id} onClick={() => setBgTheme(theme)}
                className="w-7 h-7 rounded-full transition-all hover:scale-125"
                style={{ ...theme.style,
                  border: bgTheme.id===theme.id ? "2.5px solid color-mix(in srgb, var(--color-white) 90%, transparent)" : "1px solid color-mix(in srgb, var(--color-white) 20%, transparent)",
                  transform: bgTheme.id===theme.id ? "scale(1.25)" : "scale(1)" }}/>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ── VUE NORMALE ──────────────────────────────────────────────────────────
  return (
    <div className="relative min-h-[calc(100vh-8rem)]">
      <AnimatePresence>
        {isRunning && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            className="pointer-events-none fixed inset-0">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-purple-500/10 blur-[150px]"/>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }}
        className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Session Focus</h1>
          <p className="text-muted-foreground">Reste concentré, gagne de l'XP</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setNotifEnabled(!notifEnabled)}
            className={cn("border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06]", notifEnabled && "border-violet-500/30 text-violet-400")}>
            {notifEnabled ? <Bell className="h-4 w-4"/> : <BellOff className="h-4 w-4"/>}
          </Button>

          <div className="relative">
            <Button variant="outline" size="icon" onClick={() => setShowColorPicker(!showColorPicker)}
              className="border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06]">
              <Palette className="h-4 w-4"/>
            </Button>
            <AnimatePresence>
              {showColorPicker && (
                <motion.div initial={{ opacity:0, y:8, scale:0.95 }} animate={{ opacity:1, y:0, scale:1 }}
                  exit={{ opacity:0, y:8, scale:0.95 }}
                  className="absolute right-0 top-12 z-50 rounded-2xl p-3 flex flex-col gap-2"
                  style={{ background:"var(--surface)", border:"1px solid color-mix(in srgb, var(--color-white) 10%, transparent)", backdropFilter:"blur(20px)", minWidth:170 }}>
                  <div className="text-xs font-semibold text-white/50 mb-1">Thème du fond</div>
                  {BG_THEMES.map(theme => (
                    <button key={theme.id} onClick={() => { setBgTheme(theme); setShowColorPicker(false) }}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg transition-all hover:bg-white/[0.05]">
                      <div className="w-5 h-5 rounded-full flex-shrink-0" style={{ ...theme.style,
                        border: bgTheme.id===theme.id ? "2px solid color-mix(in srgb, var(--color-white) 60%, transparent)" : "1px solid color-mix(in srgb, var(--color-white) 20%, transparent)" }}/>
                      <span className="text-xs text-white/70">{theme.label}</span>
                      {bgTheme.id===theme.id && <span className="text-xs text-purple-400 ml-auto">✓</span>}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            {isRunning && (
              <motion.div className="absolute inset-0 rounded-lg"
                animate={{ boxShadow:["0 0 0px color-mix(in srgb, var(--brand) 0%, transparent)","0 0 16px color-mix(in srgb, var(--brand) 70%, transparent)","0 0 0px color-mix(in srgb, var(--brand) 0%, transparent)"] }}
                transition={{ duration:2, repeat:Infinity }}/>
            )}
            <Button variant="outline" size="icon" onClick={toggleFullscreen}
              className={cn("border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06] relative", isRunning && "border-purple-500/40")}>
              {isFullscreen ? <Minimize2 className="h-4 w-4"/> : <Maximize2 className="h-4 w-4"/>}
            </Button>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1 }}
        className="mb-4 flex flex-wrap gap-3">
        {sessionTypes.map(s => (
          <button key={s.id} onClick={() => handleSelectSession(s)}
            className={cn("flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200",
              selected.id===s.id ? "bg-brand text-on-brand shadow-lg" : "bg-white/[0.03] text-muted-foreground hover:bg-white/[0.06] hover:text-white")}>
            <Clock className="h-4 w-4"/>
            {s.name}
            <span className="text-xs opacity-75">{s.id==="creative" ? `${customDuration} min` : `${s.duration} min`}</span>
            {s.id==="creative" && <Edit3 className="h-3 w-3 opacity-70"/>}
          </button>
        ))}
      </motion.div>

      <AnimatePresence>
        {isCreative && (
          <motion.div initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-8 }} className="mb-6">
            <div className="flex items-center gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.07] w-fit">
              <span className="text-sm text-white/50">Durée :</span>
              <input type="number" min={1} max={180} value={customDuration}
                onChange={e => {
                  const val = Number(e.target.value)
                  setCustomDuration(val)
                }}
                disabled={hasStarted}
                className="w-20 bg-white/[0.06] border border-white/[0.1] rounded-lg px-3 py-1.5 text-sm text-white text-center focus:outline-none disabled:opacity-40"/>
              <span className="text-sm text-white/50">min</span>
              <button onClick={() => timer.setPhase("focus", Math.min(180, Math.max(1, customDuration))*60, { type:"creative" })} disabled={hasStarted}
                className="px-4 py-1.5 rounded-lg text-xs font-medium text-white bg-gradient-to-r from-amber-500 to-orange-500 disabled:opacity-40">
                Appliquer
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.15 }}
        className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2">
          <span className="text-sm text-white/50">📚 Matière</span>
          <input list="ff-subjects" value={state.subject} disabled={hasStarted && !isBreak}
            onChange={e => timer.update({ subject: e.target.value.slice(0, 40) })}
            placeholder="ex. Maths, Histoire…"
            className="w-40 bg-transparent text-sm text-white placeholder:text-white/30 focus:outline-none disabled:opacity-50"/>
          <datalist id="ff-subjects">{subjects.map(s => <option key={s} value={s}/>)}</datalist>
        </div>
        <button onClick={() => setAutoBreak(v => !v)}
          className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-sm text-white/60 hover:text-white">
          <span className={cn("relative h-5 w-9 rounded-full transition-colors", autoBreak ? "bg-violet-500" : "bg-white/[0.12]")}>
            <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", autoBreak ? "left-[18px]" : "left-0.5")}/>
          </span>
          Pauses automatiques
        </button>
        {state.cycle > 0 && (
          <span className="text-xs text-white/40">🍅 {state.cycle} session{state.cycle > 1 ? "s" : ""} dans cette série</span>
        )}
      </motion.div>

      <div className="flex flex-col items-center justify-center gap-8 lg:flex-row lg:items-start lg:gap-12">
        <motion.div initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.2 }}>
          <GlassCard className="p-8 sm:p-12 relative" glow={isRunning ? "purple" : "none"}>
            <AnimatePresence>
              {justFinished && (
                <motion.div initial={{ opacity:0, scale:0.8 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0 }}
                  className="absolute inset-0 rounded-2xl flex flex-col items-center justify-center z-20"
                  style={{ background:"rgba(0,0,0,0.75)", backdropFilter:"blur(4px)" }}>
                  <motion.div animate={{ scale:[1,1.2,1] }} transition={{ duration:0.5, repeat:2 }} className="text-5xl mb-3">🎉</motion.div>
                  <div className="text-xl font-black text-white mb-1" style={{ fontFamily:"var(--font-display)" }}>{finishedText}</div>
                  <div className="text-sm text-yellow-400 font-semibold">{finishedSub}</div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="relative flex items-center justify-center">
              <svg className="h-72 w-72 sm:h-80 sm:w-80 -rotate-90">
                <circle cx="50%" cy="50%" r="140" fill="none" style={{ stroke:"color-mix(in srgb, var(--color-white) 8%, transparent)" }} strokeWidth="12"/>
                <motion.circle cx="50%" cy="50%" r="140" fill="none"
                  stroke="url(#timerGradient)" strokeWidth="12" strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference-(progress/100)*circumference}
                  transition={{ duration:0.5 }}/>
                <defs>
                  <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style={{ stopColor:"var(--brand)" }}/>
                    <stop offset="100%" style={{ stopColor:"var(--gold)" }}/>
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span key={timeLeft} initial={{ scale:1.05, opacity:0.8 }} animate={{ scale:1, opacity:1 }}
                  className="text-5xl font-bold tracking-tight sm:text-6xl">{fmt(timeLeft)}</motion.span>
                <p className="mt-2 text-sm text-muted-foreground">{phaseLabel}</p>
                {state.subject && !isBreak && <p className="text-xs text-violet-300/80">{state.subject}</p>}
                {isBreak && (
                  <button onClick={skipBreak} className="mt-2 text-xs text-white/50 underline underline-offset-2 hover:text-white">
                    Passer la pause
                  </button>
                )}
                {activeSound && (
                  <div className="flex items-center gap-1 mt-1 text-[10px] text-white/30">
                    <span className="animate-pulse">♪</span>
                    {AMBIENT_SOUNDS.find(s => s.id===activeSound)?.label}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8 flex items-center justify-center gap-4">
              <Button variant="outline" size="icon" onClick={handleReset}
                className="h-12 w-12 rounded-full border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06]">
                <RotateCcw className="h-5 w-5"/>
              </Button>

              <div className="relative">
                <motion.button onClick={handlePlayClick}
                  whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }}
                  className={cn("h-16 w-16 rounded-full text-on-brand border-0 shadow-lg transition-all flex items-center justify-center",
                    isRunning ? "bg-[var(--gold)]" : "bg-brand")}>
                  {isRunning ? <Pause className="h-6 w-6"/> : <Play className="h-6 w-6 ml-1"/>}
                </motion.button>

                <AnimatePresence>
                  {showModeChoice && (
                    <motion.div initial={{ opacity:0, y:10, scale:0.9 }} animate={{ opacity:1, y:0, scale:1 }}
                      exit={{ opacity:0, y:10, scale:0.9 }}
                      className="absolute bottom-20 left-1/2 -translate-x-1/2 z-50 w-52"
                      style={{ filter:"drop-shadow(0 8px 24px rgba(0,0,0,0.5))" }}>
                      <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45"
                        style={{ background:"var(--surface)", borderRight:"1px solid color-mix(in srgb, var(--color-white) 10%, transparent)", borderBottom:"1px solid color-mix(in srgb, var(--color-white) 10%, transparent)" }}/>
                      <div className="rounded-2xl overflow-hidden"
                        style={{ background:"var(--surface)", border:"1px solid color-mix(in srgb, var(--color-white) 10%, transparent)", backdropFilter:"blur(20px)" }}>
                        <div className="px-4 py-2 border-b border-white/[0.06]">
                          <p className="text-xs text-white/40 text-center">Comment veux-tu démarrer ?</p>
                        </div>
                        <button onClick={startHere}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/[0.05] transition-all text-left">
                          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                            style={{ background:"color-mix(in srgb, var(--brand) 15%, transparent)", border:"1px solid color-mix(in srgb, var(--brand) 20%, transparent)" }}>
                            <Play size={14} className="text-purple-400 ml-0.5"/>
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-white">Démarrer ici</div>
                            <div className="text-[10px] text-white/30">Mode normal</div>
                          </div>
                        </button>
                        <button onClick={startFullscreen}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/[0.05] transition-all text-left border-t border-white/[0.06]">
                          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                            style={{ background:"linear-gradient(135deg,color-mix(in srgb, var(--brand) 30%, transparent),rgba(99,102,241,0.2))", border:"1px solid color-mix(in srgb, var(--brand) 30%, transparent)" }}>
                            <Maximize2 size={14} className="text-purple-300"/>
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-white">Grand écran ✨</div>
                            <div className="text-[10px] text-white/30">Mode immersif</div>
                          </div>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <Button variant="outline" size="icon" onClick={toggleFullscreen}
                className="h-12 w-12 rounded-full border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06]">
                <Maximize2 className="h-5 w-5"/>
              </Button>
            </div>
          </GlassCard>
        </motion.div>

        <div className="w-full max-w-sm space-y-4">
          <motion.div initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.3 }}>
            <GlassCard className="p-5">
              <h3 className="mb-4 font-semibold">Progrès du jour</h3>
              <div className="space-y-4">
                {[
                  { icon:Target, color:"bg-[color-mix(in_srgb,var(--brand)_15%,transparent)]", iconColor:"text-brand", label:"Sessions",    value:todayStats.sessions },
                  { icon:Zap,    color:"bg-[color-mix(in_srgb,var(--gold)_18%,transparent)]", iconColor:"text-gold", label:"XP gagnés",  value:`+${todayStats.xp}`, green:true },
                  { icon:Clock,  color:"bg-[color-mix(in_srgb,var(--brand)_15%,transparent)]", iconColor:"text-brand", label:"Temps focus", value:`${Math.floor(todayStats.minutes/60)}h ${todayStats.minutes%60}min` },
                ].map((s,i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.color}`}>
                        <s.icon className={`h-5 w-5 ${s.iconColor}`}/>
                      </div>
                      <span className="text-sm text-muted-foreground">{s.label}</span>
                    </div>
                    <span className={cn("text-xl font-bold", (s as any).green && "text-gold")}>{s.value}</span>
                  </div>
                ))}
              </div>
            </GlassCard>
          </motion.div>

          <motion.div initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.4 }}>
            <GlassCard className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">Sons d'ambiance</h3>
                {activeSound && (
                  <div className="flex items-center gap-1.5 text-xs text-violet-400">
                    <motion.span animate={{ opacity:[1,0.3,1] }} transition={{ duration:1.5, repeat:Infinity }}>♪</motion.span>
                    En lecture
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {AMBIENT_SOUNDS.map(sound => (
                  <motion.button key={sound.id}
                    whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
                    onClick={() => handleSoundToggle(sound.id)}
                    className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm transition-all"
                    style={{
                      background: activeSound===sound.id
                        ? "linear-gradient(135deg,color-mix(in srgb, var(--brand) 20%, transparent),rgba(99,102,241,0.1))"
                        : "color-mix(in srgb, var(--color-white) 3%, transparent)",
                      border: activeSound===sound.id
                        ? "1px solid color-mix(in srgb, var(--brand) 40%, transparent)"
                        : "1px solid color-mix(in srgb, var(--color-white) 6%, transparent)",
                      color: activeSound===sound.id ? "#c4b5fd" : "color-mix(in srgb, var(--color-white) 50%, transparent)",
                    }}>
                    <span style={{ fontSize:18 }}>{sound.emoji}</span>
                    <span className="font-medium">{sound.label}</span>
                    {activeSound===sound.id && (
                      <motion.div className="ml-auto flex gap-0.5 items-end"
                        animate={{ opacity:[1,0.5,1] }} transition={{ duration:0.8, repeat:Infinity }}>
                        {[3,5,4,6,3].map((h,i) => (
                          <div key={i} className="w-0.5 rounded-full bg-violet-400" style={{ height:h }}/>
                        ))}
                      </motion.div>
                    )}
                  </motion.button>
                ))}
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-white/40">
                    <Volume2 size={12}/>
                    Volume
                  </div>
                  <span className="text-xs text-white/40">{Math.round(volume*100)}%</span>
                </div>
                <input type="range" min={0} max={1} step={0.05} value={volume}
                  onChange={e => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                  style={{ background:`linear-gradient(90deg, var(--brand) ${volume*100}%, color-mix(in srgb, var(--color-white) 10%, transparent) ${volume*100}%)` }}/>
              </div>
            </GlassCard>
          </motion.div>

          <motion.div initial={{ opacity:0, x:20 }} animate={{ opacity:1, x:0 }} transition={{ delay:0.5 }}>
            <GlassCard className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <Bell className="h-4 w-4 text-violet-400"/>
                <h3 className="font-semibold">Son de fin</h3>
                <button onClick={() => setNotifEnabled(!notifEnabled)}
                  className={cn("ml-auto w-9 h-5 rounded-full transition-all relative flex-shrink-0",
                    notifEnabled ? "bg-violet-500" : "bg-white/[0.12]")}>
                  <motion.div className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow"
                    animate={{ left: notifEnabled ? "18px" : "2px" }} transition={{ type:"spring", stiffness:500, damping:30 }}/>
                </button>
              </div>
              <p className="text-sm text-muted-foreground">
                {notifEnabled ? "Un accord musical joue à la fin de chaque session." : "Le son de fin est désactivé."}
              </p>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
