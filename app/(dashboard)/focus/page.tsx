"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { setSessionSky } from "@/lib/sky-store"
import { setSessionCalm } from "@/lib/calm"
import { SkyBackdrop } from "@/components/sky-backdrop"
import { sessionTypes, createFocusSession } from "@/lib/db"
import { getStudyProfile, rememberSubject as rememberSubjectInDb } from "@/lib/study"
import { useFocusTimer, breakMinutesFor, type TimerState } from "@/hooks/use-focus-timer"
import { getPrefs, savePrefs } from "@/lib/prefs"
import { playEndSound } from "@/lib/end-sounds"
import { toggleAmbientSound, stopAllSounds, setAmbientVolume, type AmbientSound } from "@/lib/ambient-sounds"
import {
  Play, Pause, RotateCcw, Maximize2, Minimize2,
  Volume2, Zap, Clock, Target, Edit3, Bell, BellOff, SkipForward,
  CloudRain, Trees, Waves, Flame, Moon, BookOpen, SlidersHorizontal, Users,
} from "lucide-react"
import Link from "next/link"
import { coinsFor } from "@/lib/town"
import { cn } from "@/lib/utils"
import { useFocusChapter, ChapterBar, ReviewDialog } from "@/components/chapter-focus"
import type { Chapter } from "@/lib/memoire"

const AMBIENT_SOUNDS = [
  { id:"rain"   as AmbientSound, label:"Pluie",    icon:CloudRain },
  { id:"forest" as AmbientSound, label:"Forêt",    icon:Trees },
  { id:"ocean"  as AmbientSound, label:"Océan",    icon:Waves },
  { id:"fire"   as AmbientSound, label:"Feu",      icon:Flame },
  { id:"night"  as AmbientSound, label:"Nuit",     icon:Moon },
]

export default function FocusPage() {
  const [selected, setSelected]           = useState(sessionTypes[0])
  const [customDuration, setCustomDuration] = useState(60)
  const [isFullscreen, setIsFullscreen]   = useState(false)
  const [notifEnabled, setNotifEnabled]   = useState(true)
  const [autoBreak, setAutoBreak]         = useState(true)
  const [showSettings, setShowSettings]   = useState(false)
  const [todayStats, setTodayStats]       = useState({ sessions:0, xp:0, minutes:0 })
  const [lastXp, setLastXp]               = useState<number | null>(null)
  const [gardenGain, setGardenGain]       = useState<number | null>(null)
  const [subjects, setSubjects]           = useState<string[]>([])
  const [showModeChoice, setShowModeChoice]   = useState(false)
  const [justFinished, setJustFinished]       = useState<null | "focus" | "break">(null)
  const [activeSound, setActiveSound]         = useState<AmbientSound>(null)
  const [volume, setVolume]                   = useState(0.4)
  const [petalsFalling, setPetalsFalling]     = useState<string | null>(null)
  const [askContinue, setAskContinue]         = useState(false)
  const [stoppedProud, setStoppedProud]       = useState(false)
  // Temps passé hors de StudySeal pendant la session en cours (moitié moins de pièces au-delà d'1 min)
  const awaySec  = useRef(0)
  const hiddenAt = useRef<number | null>(null)
  const modeChoiceTimeout = useRef<NodeJS.Timeout | undefined>(undefined)
  // Le chapitre révisé pendant la session (programme)
  const fc = useFocusChapter()
  const chapterRef = useRef<Chapter | null>(null)
  chapterRef.current = fc.chapter
  const [reviewFor, setReviewFor] = useState<Chapter | null>(null)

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
    const t = getPrefs().timer
    playEndSound(t.sound, t.volume)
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
      // Temps hors de l'onglet, y compris l'absence en cours (jusqu'à la fin prévue de la session)
      let away = awaySec.current
      if (hiddenAt.current !== null) away += Math.max(0, (Math.min(Date.now(), ended.endAt ?? Date.now()) - hiddenAt.current) / 1000)
      const distracted = away >= 60
      setGardenGain(coinsFor(minutes, distracted))
      // Session sur un chapitre (au moins 10 min) : on demande comment c'était
      if (chapterRef.current && minutes >= 10) setReviewFor(chapterRef.current)
      awaySec.current = 0; hiddenAt.current = document.hidden ? Date.now() : null
      createFocusSession({ session_type: ended.type, duration: minutes, subject: ended.subject, distracted })
        .then(r => {
          if (!r) return
          setLastXp(r.xpEarned)
          setTodayStats(p => ({ sessions:p.sessions+1, xp:p.xp+r.xpEarned, minutes:p.minutes+minutes }))
        })
      if (ended.mini) {
        // « Juste 5 minutes » : pas de pause automatique, on propose de continuer
        timer.setPhase("focus", ended.total, { cycle, mini: false })
        setAskContinue(true)
      } else if (prefs.current.autoBreak) {
        const pause = getPrefs().timer.pause
        const breakMin = pause === "auto" ? breakMinutesFor(minutes, cycle)
          : cycle % 4 === 0 ? Math.min(30, Number(pause) * 2) : Number(pause)
        timer.setPhase("break", breakMin * 60, { cycle }, true)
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

  // ── Quitter l'onglet pendant une session : des pétales tombent ──
  const focusRunning = isRunning && !isBreak
  useEffect(() => {
    if (!focusRunning) { hiddenAt.current = null; return }
    const onVis = () => {
      if (document.hidden) { hiddenAt.current = Date.now(); return }
      if (hiddenAt.current === null) return
      const dt = (Date.now() - hiddenAt.current) / 1000
      hiddenAt.current = null
      if (dt < 10) return
      const before = awaySec.current
      awaySec.current += dt
      const label = dt < 60 ? `${Math.round(dt)} s` : `${Math.round(dt / 60)} min`
      setPetalsFalling(
        awaySec.current >= 60 && before < 60
          ? `Tu as quitté StudySeal ${label} : cette session rapportera moitié moins de pièces.`
          : awaySec.current >= 60
            ? `Encore ${label} hors de StudySeal. Reviens à ta session.`
            : `Tu as quitté StudySeal ${label}. Au-delà d'une minute, ta session rapporte moitié moins de pièces.`)
      setTimeout(() => setPetalsFalling(null), 6500)
    }
    document.addEventListener("visibilitychange", onVis)
    return () => document.removeEventListener("visibilitychange", onVis)
  }, [focusRunning])

  // Sur téléphone : l'écran reste allumé pendant la session (sinon il se verrouille et l'onglet se cache)
  useEffect(() => {
    if (!focusRunning || !("wakeLock" in navigator)) return
    let lock: { release: () => Promise<void> } | null = null
    let alive = true
    const get = async () => { try { lock = await (navigator as any).wakeLock.request("screen") } catch {} }
    get()
    const onVis = () => { if (!document.hidden && alive) get() }
    document.addEventListener("visibilitychange", onVis)
    return () => { alive = false; document.removeEventListener("visibilitychange", onVis); lock?.release().catch(() => {}) }
  }, [focusRunning])

  // ── « Juste 5 minutes » ──
  function continueWith(choice: "10" | "25" | "stop") {
    setAskContinue(false)
    awaySec.current = 0
    if (choice === "stop") { setStoppedProud(true); setTimeout(() => setStoppedProud(false), 6000); return }
    if (choice === "10") {
      const creative = sessionTypes.find(s => s.id === "creative")!
      setSelected(creative); setCustomDuration(10)
      timer.setPhase("focus", 600, { type: "creative", mini: true }, true)
    } else {
      const pomo = sessionTypes.find(s => s.id === "pomodoro")!
      setSelected(pomo)
      timer.setPhase("focus", pomo.duration * 60, { type: "pomodoro", mini: false }, true)
    }
  }

  useEffect(() => () => stopAllSounds(), [])

  // Préférences (pauses auto) et matières déjà utilisées
  useEffect(() => { setAutoBreak(getPrefs().timer.autoBreak) }, [])
  function toggleAutoBreak() {
    const next = !autoBreak
    setAutoBreak(next)
    savePrefs({ timer: { ...getPrefs().timer, autoBreak: next } }).catch(() => {})
  }
  useEffect(() => { getStudyProfile().then(p => { if (p) setSubjects(p.subjects) }) }, [])

  function rememberSubject(subject: string) {
    rememberSubjectInDb(subject, subjects).then(setSubjects).catch(() => {})
  }


  // Après rechargement : remettre le bon type de session
  useEffect(() => {
    if (!timer.restored) return
    // Minuteur au repos : on prépare la session choisie dans les Paramètres
    const idle = state.phase === "focus" && state.endAt === null && state.remaining === state.total
    const q = new URLSearchParams(window.location.search)
    if (q.get("juste") === "5") {
      window.history.replaceState(null, "", "/focus")
      if (idle || !(state.endAt !== null)) {
        const creative = sessionTypes.find(s => s.id === "creative")!
        setSelected(creative); setCustomDuration(5)
        awaySec.current = 0
        timer.setPhase("focus", 300, { type: "creative", cycle: 0, mini: true, subject: q.get("matiere")?.slice(0, 40) ?? state.subject }, true)
        return
      }
    }
    if (idle) {
      const pt = getPrefs().timer
      const def = sessionTypes.find(s => s.id === pt.session) ?? sessionTypes[1]
      const custom = Math.min(180, Math.max(5, Math.round(pt.custom) || 60))
      setSelected(def)
      setCustomDuration(custom)
      timer.setPhase("focus", (def.id === "creative" ? custom : def.duration) * 60, { type: def.id, cycle: 0 })
      return
    }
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
    document.title = `${fmt(timeLeft)} · ${isBreak ? "Pause" : "Focus"} — StudySeal`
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
    timer.setPhase("focus", activeDuration * 60, { mini: false })
    awaySec.current = 0
    setJustFinished(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDuration])

  const handleSelectSession = (s: typeof sessionTypes[0]) => {
    setSelected(s)
    timer.setPhase("focus", (s.id==="creative" ? customDuration : s.duration) * 60, { type: s.id, mini: false })
    awaySec.current = 0
    setShowModeChoice(false)
    setJustFinished(null)
  }

  // Le chapitre choisi donne la matière de la session
  useEffect(() => {
    if (fc.chapter && !(hasStarted && !isBreak)) timer.update({ subject: fc.chapter.subject })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fc.chapter?.id])

  function nextInPlan(after: Chapter) {
    return fc.plan.find(c => c.id !== after.id && c.id !== reviewFor?.id) ?? null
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

  const glass = "border border-line bg-surface shadow-[0_8px_24px_-18px_rgba(0,0,0,.35)]"

  // ── Le temps, en grand, à l'encre ──
  const clock = (big: boolean) => (
    <div className="relative isolate flex flex-col items-center text-center">
      <div aria-hidden className={cn("land-blob-a pointer-events-none absolute left-1/2 top-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,106,46,.22),rgba(255,212,0,.08)_45%,transparent_70%)] blur-2xl", big ? "h-[34rem] w-[34rem]" : "h-[26rem] w-[26rem]")} />
      <AnimatePresence mode="wait">
        {justFinished ? (
          <motion.div key="done" initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} exit={{ opacity:0 }}
            className="flex flex-col items-center">
            <span className="font-display font-extrabold text-white" style={{ fontSize: big ? 120 : 84, lineHeight: 1 }}>{finishedText}</span>
            <span className="mt-3 text-2xl font-bold text-gold">{finishedSub}</span>
            {justFinished === "focus" && gardenGain !== null && (
              <Link href="/jardin" className="kz-cta mt-4 inline-flex min-h-11 items-center px-5 text-sm font-semibold">+{gardenGain} pièces : ouvrir mon jardin</Link>
            )}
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
              {state.subject && !isBreak && <> · <b className="ss-seal-text">{state.subject}</b></>}
              {state.cycle > 0 && <> · session {(state.cycle % 4) + 1} sur 4</>}
            </span>
            <span aria-hidden className="mt-5 block h-1.5 w-[min(22rem,70vw)] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--ink)_10%,transparent)]">
              <span className="block h-full rounded-full bg-[linear-gradient(90deg,#ffd400,#ff8a2a,#e0380d)] transition-[width] duration-700 ease-out" style={{ width: `${Math.max(hasStarted ? 2 : 0, progress)}%` }} />
            </span>
            {!isBreak && (
              <span className="mt-3 text-sm font-bold text-gold">
                +{coinsFor(Math.round((state.total || activeDuration * 60) / 60))} pièces pour ton jardin à la fin
              </span>
            )}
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
          className={cn("relative flex items-center justify-center rounded-full bg-[linear-gradient(135deg,#ff8a2a,#e0380d_55%,#b8260a)] text-[#fff] shadow-[0_18px_40px_-14px_rgba(212,47,11,.85),inset_0_1px_0_rgba(255,255,255,.25)]", big ? "h-24 w-24" : "h-20 w-20")}>
          {!isRunning && <span aria-hidden className="ss-ping pointer-events-none absolute inset-0 rounded-full" />}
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
            activeSound===s.id ? "!border-transparent !bg-ink !text-[var(--paper)]" : "text-white/75 hover:text-white")}>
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

  // ── Pétales, « on continue ? » et message de fin ──
  const overlays = (
    <>
      <AnimatePresence>
        {petalsFalling && (
          <motion.div key="petals" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-live="polite">
            <div className="absolute inset-x-0 top-20 mx-auto w-fit max-w-[92%] rounded-xl border border-gold bg-gold-soft px-5 py-3 text-center text-sm font-bold text-ink shadow-[var(--shadow)]">
              {petalsFalling}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {askContinue && (
          <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="On continue ?">
            <motion.div initial={{ scale: 0.94, y: 10 }} animate={{ scale: 1, y: 0 }}
              className="w-full max-w-sm rounded-3xl border border-line bg-surface p-6 text-center shadow-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-seal">C'est fait</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.03em]">Le plus dur est <span className="ss-seal-text">passé.</span></h2>
              <p className="mt-2 text-white/70">Tu as démarré, ton cerveau est chaud. On continue un peu ?</p>
              <div className="mt-5 space-y-2">
                <button onClick={() => continueWith("10")} className="kz-cta w-full py-3 font-semibold">Encore 10 minutes</button>
                <button onClick={() => continueWith("25")} className="ss-btn ss-btn-ghost w-full">Une vraie session de 25 min</button>
                <button onClick={() => continueWith("stop")} className="w-full py-2 text-sm font-semibold text-white/60 hover:text-white">J'arrête là pour aujourd'hui</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {stoppedProud && (
          <motion.div key="proud" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="fixed inset-x-0 bottom-24 z-[80] mx-auto w-fit max-w-[92%] rounded-xl border border-gold bg-gold-soft px-5 py-3 text-center text-sm font-bold text-ink shadow-[var(--shadow)] lg:bottom-10">
            5 minutes, c'est toujours mieux que zéro. Ta série est sauvée, à demain !
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )

  // ── MODE PLEIN ÉCRAN : rien que le ciel et le temps ──
  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-[70] isolate flex flex-col items-center justify-center gap-12 px-6">
        <SkyBackdrop className="absolute inset-0" />
        {clock(true)}
        {controls(true)}
        <div className="absolute bottom-8">{sounds}</div>
        {overlays}
      </div>
    )
  }

  // ── VUE NORMALE ──
  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] flex-col items-center">
      {overlays}
      <ReviewDialog chapter={reviewFor} next={reviewFor ? nextInPlan(reviewFor) : null}
        onSaved={c => fc.replace(c)}
        onClose={() => { setReviewFor(null); fc.choose(null) }}
        onNext={c => { setReviewFor(null); fc.choose(c.id) }} />
      {/* Le chapitre révisé */}
      <div className="mb-4 flex w-full justify-center">
        <ChapterBar {...fc} locked={hasStarted && !isBreak} />
      </div>
      {/* Réglages de la session */}
      <div className="flex w-full flex-wrap items-center justify-center gap-2">
        {sessionTypes.map(s => (
          <button key={s.id} onClick={() => handleSelectSession(s)} disabled={hasStarted && !isBreak}
            className={cn("flex items-center gap-2 rounded-full px-4 py-2 text-sm transition disabled:opacity-50", glass,
              selected.id===s.id ? "!border-transparent !bg-[linear-gradient(135deg,#ff6a2e,#d42f0b)] font-semibold !text-[#fff] shadow-[0_10px_22px_-12px_rgba(212,47,11,.8)]" : "text-white/75 hover:text-white")}>
            {s.name}
            <span className="text-xs opacity-75">{s.id==="creative" ? `${customDuration} min` : `${s.duration} min`}</span>
            {s.id==="creative" && <Edit3 className="h-3 w-3 opacity-70"/>}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <label className={cn("flex items-center gap-2 rounded-full px-4 py-2", glass)}>
          <BookOpen className="h-4 w-4 text-white/60"/>
          <input list="ff-subjects" value={state.subject} disabled={(hasStarted && !isBreak) || !!fc.chapter}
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
                  <button onClick={toggleAutoBreak} role="switch" aria-checked={autoBreak}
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

      {/* Le temps */}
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
