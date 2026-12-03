"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { setSessionSky } from "@/lib/sky-store"
import { setSessionCalm } from "@/lib/calm"
import { SkyBackdrop } from "@/components/sky-backdrop"
import { sessionTypes, createFocusSession } from "@/lib/db"
import { getStudyProfile, rememberSubject as rememberSubjectInDb } from "@/lib/study"
import { useFocusTimer, breakMinutesFor, type TimerState } from "@/hooks/use-focus-timer"
import { toggleAmbientSound, stopAllSounds, setAmbientVolume, type AmbientSound } from "@/lib/ambient-sounds"
import {
  Play, Pause, RotateCcw, Maximize2, Minimize2,
  Volume2, Zap, Clock, Target, Edit3, Bell, BellOff, SkipForward,
  CloudRain, Trees, Waves, Flame, Moon, BookOpen, SlidersHorizontal, Users,
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

const AMBIENT_SOUNDS = [
  { id:"rain"   as AmbientSound, label:"Pluie",    icon:CloudRain },
  { id:"forest" as AmbientSound, label:"Forêt",    icon:Trees },
  { id:"ocean"  as AmbientSound, label:"Océan",    icon:Waves },
  { id:"fire"   as AmbientSound, label:"Feu",      icon:Flame },
  { id:"night"  as AmbientSound, label:"Nuit",     icon:Moon },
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
  const [showSettings, setShowSettings]   = useState(false)
  const [todayStats, setTodayStats]       = useState({ sessions:0, xp:0, minutes:0 })
  const [lastXp, setLastXp]               = useState<number | null>(null)
  const [subjects, setSubjects]           = useState<string[]>([])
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
  const finishedText = justFinished === "break" ? "Pause terminée" : "Session terminée"
  const finishedSub  = justFinished === "break" ? "On repart ?" : lastXp !== null ? `+${lastXp} XP` : "Enregistrement…"
  const remainingMin = Math.ceil(timeLeft / 60)

  // L'astre du décor suit la progression de la session (« alchimie »)
  useEffect(() => {
    // Avant le départ, l'astre attend juste au-dessus de l'horizon, à gauche
    setSessionSky({ progress: hasStarted || isBreak ? Math.max(0.04, progress / 100) : 0.04 })
  }, [progress, hasStarted, isBreak])
  useEffect(() => () => setSessionSky(null), [])
  // Mode calme automatique pendant que le timer tourne
  useEffect(() => { setSessionCalm(isRunning) }, [isRunning])
  useEffect(() => () => setSessionCalm(false), [])

  const glass = "border border-[color-mix(in_srgb,var(--color-white)_18%,transparent)] bg-[color-mix(in_srgb,var(--panel)_55%,transparent)] backdrop-blur-xl"

  // ── Le temps, translucide, posé dans le ciel ──
  const clock = (big: boolean) => (
    <div className="relative flex flex-col items-center text-center">
      <AnimatePresence mode="wait">
        {justFinished ? (
          <motion.div key="done" initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0 }}
            className="flex flex-col items-center">
            <span className="font-display font-extrabold text-white" style={{ fontSize: big ? 120 : 84, lineHeight: 1 }}>{finishedText}</span>
            <span className="mt-3 text-2xl font-bold text-gold">{finishedSub}</span>
          </motion.div>
        ) : (
          <motion.div key="time" initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} className="flex flex-col items-center">
            <span className="kz-glass-time select-none font-display font-extrabold tabular-nums"
              style={{ fontSize: big ? "clamp(120px,17vw,240px)" : "clamp(96px,13vw,190px)", lineHeight: 1, letterSpacing: "-0.03em" }}
              role="timer" aria-live="off" aria-label={`${remainingMin} minutes restantes`}>
              {fmt(timeLeft)}
            </span>
            <span className="mt-4 text-base tracking-wide text-white/70">
              {phaseLabel}
              {state.subject && !isBreak && <> · <b className="text-brand">{state.subject}</b></>}
              {state.cycle > 0 && <> · session {(state.cycle % 4) + 1} sur 4</>}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )

  // ── Commandes en verre ──
  const controls = (big: boolean) => (
    <div className="relative flex items-center gap-4">
      <button onClick={handleReset} aria-label="Recommencer"
        className={cn("flex items-center justify-center rounded-full text-white/80 transition hover:text-white", glass, big ? "h-14 w-14" : "h-12 w-12")}>
        <RotateCcw className="h-5 w-5"/>
      </button>
      <div className="relative">
        <motion.button onClick={handlePlayClick} whileHover={{ scale:1.05 }} whileTap={{ scale:0.95 }}
          aria-label={isRunning ? "Pause" : "Démarrer"}
          className={cn("flex items-center justify-center rounded-full text-white", glass, big ? "h-24 w-24" : "h-20 w-20",
            !isRunning && "shadow-[0_0_40px_color-mix(in_srgb,var(--brand)_35%,transparent)]")}>
          {isRunning ? <Pause className="h-8 w-8 fill-current"/> : <Play className="ml-1 h-8 w-8 fill-current"/>}
        </motion.button>
        <AnimatePresence>
          {showModeChoice && !big && (
            <motion.div initial={{ opacity:0, y:10, scale:0.95 }} animate={{ opacity:1, y:0, scale:1 }} exit={{ opacity:0, y:10, scale:0.95 }}
              className="absolute bottom-24 left-1/2 z-50 w-56 -translate-x-1/2 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
              <p className="border-b border-line px-4 py-2 text-center text-xs text-white/50">Comment veux-tu démarrer ?</p>
              <button onClick={startHere} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.05]">
                <Play className="h-4 w-4 text-brand"/><span className="text-sm font-semibold text-white">Ici</span>
              </button>
              <button onClick={startFullscreen} className="flex w-full items-center gap-3 border-t border-line px-4 py-3 text-left hover:bg-white/[0.05]">
                <Maximize2 className="h-4 w-4 text-brand"/><span className="text-sm font-semibold text-white">En plein écran</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {isBreak ? (
        <button onClick={skipBreak} aria-label="Passer la pause"
          className={cn("flex items-center justify-center rounded-full text-white/80 transition hover:text-white", glass, big ? "h-14 w-14" : "h-12 w-12")}>
          <SkipForward className="h-5 w-5"/>
        </button>
      ) : (
        <button onClick={toggleFullscreen} aria-label={isFullscreen ? "Quitter le plein écran" : "Plein écran"}
          className={cn("flex items-center justify-center rounded-full text-white/80 transition hover:text-white", glass, big ? "h-14 w-14" : "h-12 w-12")}>
          {isFullscreen ? <Minimize2 className="h-5 w-5"/> : <Maximize2 className="h-5 w-5"/>}
        </button>
      )}
    </div>
  )

  // ── Sons d'ambiance en pastilles ──
  const sounds = (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {AMBIENT_SOUNDS.map(s => (
        <button key={s.id} onClick={() => handleSoundToggle(s.id)}
          className={cn("flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm transition", glass,
            activeSound===s.id ? "!bg-brand !text-on-brand !border-transparent" : "text-white/75 hover:text-white")}>
          <s.icon className="h-4 w-4"/>{s.label}
        </button>
      ))}
      {activeSound && (
        <label className={cn("flex items-center gap-2 rounded-full px-3.5 py-2 text-xs text-white/70", glass)}>
          <Volume2 className="h-3.5 w-3.5"/>
          <input type="range" min={0} max={1} step={0.05} value={volume} aria-label="Volume"
            onChange={e => handleVolumeChange(parseFloat(e.target.value))} className="w-24 accent-[var(--brand)]"/>
        </label>
      )}
    </div>
  )

  // ── MODE PLEIN ÉCRAN : rien que le ciel et le temps ──
  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[70] isolate flex flex-col items-center justify-center gap-12 px-6">
        <SkyBackdrop className="absolute inset-0" />
        {clock(true)}
        {controls(true)}
        <div className="absolute bottom-8">{sounds}</div>
      </div>
    )
  }

  // ── VUE NORMALE ──
  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center">
      {/* Réglages de la session */}
      <div className="flex w-full flex-wrap items-center justify-center gap-2">
        {sessionTypes.map(s => (
          <button key={s.id} onClick={() => handleSelectSession(s)} disabled={hasStarted && !isBreak}
            className={cn("flex items-center gap-2 rounded-full px-4 py-2 text-sm transition disabled:opacity-50", glass,
              selected.id===s.id ? "!bg-brand !text-on-brand !border-transparent font-semibold" : "text-white/75 hover:text-white")}>
            {s.name}
            <span className="text-xs opacity-75">{s.id==="creative" ? `${customDuration} min` : `${s.duration} min`}</span>
            {s.id==="creative" && <Edit3 className="h-3 w-3 opacity-70"/>}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <label className={cn("flex items-center gap-2 rounded-full px-4 py-2", glass)}>
          <BookOpen className="h-4 w-4 text-white/60"/>
          <input list="ff-subjects" value={state.subject} disabled={hasStarted && !isBreak}
            onChange={e => timer.update({ subject: e.target.value.slice(0, 40) })}
            placeholder="Matière (ex. Maths)" aria-label="Matière"
            className="w-36 bg-transparent text-sm text-white placeholder:text-white/65 focus:outline-none disabled:opacity-60"/>
          <datalist id="ff-subjects">{subjects.map(s => <option key={s} value={s}/>)}</datalist>
        </label>
        <div className="relative">
          <button onClick={() => setShowSettings(v => !v)} aria-expanded={showSettings} aria-label="Réglages de la session"
            className={cn("flex items-center gap-2 rounded-full px-4 py-2 text-sm text-white/70 hover:text-white", glass)}>
            <SlidersHorizontal className="h-4 w-4"/> Réglages
          </button>
          <AnimatePresence>
            {showSettings && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowSettings(false)} aria-hidden="true"/>
                <motion.div initial={{ opacity:0, y:-6 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-6 }}
                  className="absolute left-1/2 top-12 z-50 w-64 -translate-x-1/2 rounded-2xl border border-line bg-surface p-2 shadow-2xl">
                  {isCreative && (
                    <label className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm text-white/80">
                      Durée (mode Créatif)
                      <span className="flex items-center gap-1">
                        <input type="number" min={1} max={180} value={customDuration} disabled={hasStarted}
                          onChange={e => setCustomDuration(Number(e.target.value))}
                          onBlur={() => timer.setPhase("focus", Math.min(180, Math.max(1, customDuration))*60, { type:"creative" })}
                          className="w-14 rounded-lg border border-line bg-panel px-2 py-1 text-center text-white focus:outline-none"/> min
                      </span>
                    </label>
                  )}
                  <button onClick={() => setAutoBreak(v => !v)} role="switch" aria-checked={autoBreak}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-white/80 hover:bg-white/[0.05]">
                    Pauses automatiques
                    <span className={cn("relative h-5 w-9 rounded-full transition-colors", autoBreak ? "bg-brand" : "bg-white/20")}>
                      <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", autoBreak ? "left-[18px]" : "left-0.5")}/>
                    </span>
                  </button>
                  <button onClick={() => setNotifEnabled(!notifEnabled)} role="switch" aria-checked={notifEnabled}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-white/80 hover:bg-white/[0.05]">
                    <span className="flex items-center gap-2">{notifEnabled ? <Bell className="h-4 w-4"/> : <BellOff className="h-4 w-4"/>} Son de fin</span>
                    <span className={cn("relative h-5 w-9 rounded-full transition-colors", notifEnabled ? "bg-brand" : "bg-white/20")}>
                      <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all", notifEnabled ? "left-[18px]" : "left-0.5")}/>
                    </span>
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Le temps, dans le ciel */}
      <div className="flex flex-1 flex-col items-center justify-center gap-10 py-10">
        {clock(false)}
        {controls(false)}
      </div>

      {/* Ambiance et progrès du jour */}
      <div className="flex w-full flex-col items-center gap-3 pb-4">
        {sounds}
        <div className="flex flex-wrap justify-center gap-2 text-sm">
          {[
            { icon: Target, label: `${todayStats.sessions} session${todayStats.sessions > 1 ? "s" : ""}` },
            { icon: Clock,  label: `${Math.floor(todayStats.minutes/60)}h${String(todayStats.minutes%60).padStart(2,"0")} aujourd'hui` },
            { icon: Zap,    label: `+${todayStats.xp} XP`, gold: true },
          ].map(s => (
            <span key={s.label} className={cn("flex items-center gap-1.5 rounded-full px-3.5 py-1.5", glass, s.gold ? "text-gold font-semibold" : "text-white/70")}>
              <s.icon className="h-3.5 w-3.5"/>{s.label}
            </span>
          ))}
        </div>
        <Link href="/salle" className={cn("mt-1 flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-white/80 hover:text-white", glass)}>
          <Users className="h-4 w-4 text-brand"/> Réviser à plusieurs
        </Link>
      </div>
    </div>
  )
}
