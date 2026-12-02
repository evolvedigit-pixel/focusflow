"use client"

// Mode calme : moins d'animations décoratives.
//  - activé en permanence par l'étudiant (Paramètres), ou
//  - activé automatiquement pendant une session de Focus.
// Le réglage « réduire les animations » du système est toujours respecté.

import { useEffect, useState } from "react"

const KEY = "kz-calm"
const EVENT = "kz-calm"
let sessionActive = false

export function getCalmPref(): boolean {
  try { return localStorage.getItem(KEY) === "1" } catch { return false }
}

function apply() {
  if (typeof document === "undefined") return
  const on = getCalmPref() || sessionActive
  if (on) document.documentElement.dataset.calm = "1"
  else delete document.documentElement.dataset.calm
  window.dispatchEvent(new Event(EVENT))
}

export function setCalmPref(on: boolean) {
  try { localStorage.setItem(KEY, on ? "1" : "0") } catch {}
  apply()
}

/** Appelé par la page Focus quand une session tourne ou s'arrête */
export function setSessionCalm(on: boolean) {
  if (sessionActive === on) return
  sessionActive = on
  apply()
}

export function useCalm() {
  const [pref, setPref] = useState(false)
  const [active, setActive] = useState(false)
  useEffect(() => {
    const sync = () => { setPref(getCalmPref()); setActive(document.documentElement.dataset.calm === "1") }
    apply(); sync()
    window.addEventListener(EVENT, sync)
    return () => window.removeEventListener(EVENT, sync)
  }, [])
  return { pref, active, setPref: (on: boolean) => setCalmPref(on) }
}
