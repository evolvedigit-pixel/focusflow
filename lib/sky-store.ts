"use client"

// Permet à une page (le timer Focus) de prendre la main sur l'astre du décor :
// au lieu de suivre l'heure réelle, le soleil (ou la lune) suit la progression de la session.

import { useSyncExternalStore } from "react"

export type SessionSky = { progress: number } | null

let current: SessionSky = null
const listeners = new Set<() => void>()

export function setSessionSky(next: SessionSky) {
  const same = (current === null && next === null) ||
    (current !== null && next !== null && Math.abs(current.progress - next.progress) < 0.0005)
  if (same) return
  current = next
  listeners.forEach(l => l())
}

export function useSessionSky(): SessionSky {
  return useSyncExternalStore(
    cb => { listeners.add(cb); return () => listeners.delete(cb) },
    () => current,
    () => null,
  )
}
