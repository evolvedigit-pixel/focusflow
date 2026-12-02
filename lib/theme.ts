"use client"

// Ambiance de l'app : « day » (lever de soleil, 6 h → 18 h) ou « night » (Kyoto, 18 h → 6 h).
// La préférence (« auto », « day » ou « night ») est gardée dans le navigateur.

import { useEffect, useState } from "react"

export type ThemeName = "day" | "night"
export type ThemePref = "auto" | ThemeName

const KEY = "kz-theme"
export const DAY_START = 6
export const NIGHT_START = 18

export function themeForHour(h: number): ThemeName {
  return h >= DAY_START && h < NIGHT_START ? "day" : "night"
}

export function getThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY)
    return v === "day" || v === "night" ? v : "auto"
  } catch { return "auto" }
}

export function resolveTheme(pref: ThemePref, date = new Date()): ThemeName {
  return pref === "auto" ? themeForHour(date.getHours()) : pref
}

export function applyTheme(pref: ThemePref) {
  try { localStorage.setItem(KEY, pref) } catch {}
  document.documentElement.dataset.theme = resolveTheme(pref)
  window.dispatchEvent(new Event("kz-theme"))
}

/** Script exécuté avant l'affichage pour éviter un flash de la mauvaise ambiance */
export const themeInitScript = `(function(){try{var p=localStorage.getItem('${KEY}')||'auto';var h=new Date().getHours();document.documentElement.dataset.theme=(p==='day'||p==='night')?p:((h>=${DAY_START}&&h<${NIGHT_START})?'day':'night');}catch(e){document.documentElement.dataset.theme='night';}})();`

/** Thème actuel + préférence, mis à jour en direct (et toutes les minutes en mode auto) */
export function useTheme() {
  const [theme, setTheme] = useState<ThemeName>("night")
  const [pref, setPref] = useState<ThemePref>("auto")
  useEffect(() => {
    const sync = () => {
      const p = getThemePref()
      setPref(p)
      const t = resolveTheme(p)
      if (document.documentElement.dataset.theme !== t) document.documentElement.dataset.theme = t
      setTheme(t)
    }
    sync()
    window.addEventListener("kz-theme", sync)
    const id = setInterval(sync, 60_000)
    return () => { window.removeEventListener("kz-theme", sync); clearInterval(id) }
  }, [])
  return { theme, pref, setPref: (p: ThemePref) => applyTheme(p) }
}

/** L'heure courante, rafraîchie toutes les minutes (pour la course du soleil) */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
