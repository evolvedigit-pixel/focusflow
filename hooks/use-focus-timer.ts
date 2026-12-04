"use client"

// Timer basé sur l'heure de fin : il reste exact même si l'onglet est en arrière-plan
// (les navigateurs y ralentissent setInterval) et il survit au rechargement de la page.

import { useCallback, useEffect, useRef, useState } from "react"

export type TimerPhase = "focus" | "break"

export type TimerState = {
  phase: TimerPhase
  total: number          // durée totale de la phase, en secondes
  endAt: number | null   // horodatage de fin quand le timer tourne
  remaining: number      // secondes restantes quand le timer est en pause
  type: string           // type de session (pomodoro, deep-work…)
  subject: string        // matière travaillée
  cycle: number          // nombre de sessions de focus terminées dans la série
  mini?: boolean         // session « Juste 5 minutes » : on demande « on continue ? » à la fin
}

const KEY = "ff-focus-timer-v1"

function load(): TimerState | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as TimerState) : null
  } catch { return null }
}
function save(s: TimerState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch {}
}

export function useFocusTimer(defaults: { total: number; type: string }, onPhaseEnd: (ended: TimerState) => void) {
  const [state, setState] = useState<TimerState>({
    phase: "focus", total: defaults.total, endAt: null, remaining: defaults.total,
    type: defaults.type, subject: "", cycle: 0,
  })
  const [restored, setRestored] = useState(false)
  const [, setTick] = useState(0)
  const firedFor = useRef<number | null>(null)
  const onEndRef = useRef(onPhaseEnd)
  onEndRef.current = onPhaseEnd

  // Restauration après rechargement
  useEffect(() => {
    const s = load()
    if (s) setState(s)
    setRestored(true)
  }, [])

  useEffect(() => { if (restored) save(state) }, [state, restored])

  const running = state.endAt !== null
  const timeLeft = running ? Math.max(0, Math.ceil((state.endAt! - Date.now()) / 1000)) : state.remaining

  // Rafraîchit l'affichage ; l'heure réelle est relue à chaque fois
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setTick(t => t + 1), 250)
    const wake = () => setTick(t => t + 1)
    document.addEventListener("visibilitychange", wake)
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", wake) }
  }, [running])

  // Fin de phase (une seule fois par phase)
  useEffect(() => {
    if (!running || timeLeft > 0) return
    if (firedFor.current === state.endAt) return
    firedFor.current = state.endAt
    const ended = state
    setState(s => ({ ...s, endAt: null, remaining: 0 }))
    onEndRef.current(ended)
  }, [running, timeLeft, state])

  const start = useCallback(() => {
    setState(s => {
      const rem = s.remaining > 0 ? s.remaining : s.total
      return { ...s, endAt: Date.now() + rem * 1000, remaining: rem }
    })
  }, [])

  const pause = useCallback(() => {
    setState(s => s.endAt === null ? s
      : { ...s, endAt: null, remaining: Math.max(0, Math.ceil((s.endAt - Date.now()) / 1000)) })
  }, [])

  /** Prépare une phase sans la lancer (ou en la lançant si autoStart) */
  const setPhase = useCallback((phase: TimerPhase, totalSec: number, patch: Partial<TimerState> = {}, autoStart = false) => {
    setState(s => ({
      ...s, ...patch, phase, total: totalSec, remaining: totalSec,
      endAt: autoStart ? Date.now() + totalSec * 1000 : null,
    }))
  }, [])

  const update = useCallback((patch: Partial<TimerState>) => setState(s => ({ ...s, ...patch })), [])

  return { state, restored, running, timeLeft, start, pause, setPhase, update }
}

/** Durée de pause recommandée après une session de focus */
export function breakMinutesFor(focusMin: number, cycle: number): number {
  if (focusMin <= 30) return cycle > 0 && cycle % 4 === 0 ? 15 : 5
  return 10
}
