"use client"

// Préférences de l'élève (minuteur, jours de repos, fin de journée, classement, rappel).
// Enregistrées dans profiles.prefs pour suivre l'élève sur tous ses appareils,
// avec une copie dans le navigateur pour être lues tout de suite au chargement.

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"

export type EndSound = "carillon" | "cloche" | "doux" | "aucun"
export type LeaderboardChoice = "public" | "sans_photo" | "masque"

/** Un contrôle annoncé par l'élève : StudySeal prépare le plan jusqu'au jour J */
export type Controle = { id: string; subject: string; name: string; date: string; ficheId?: string | null }

export type Prefs = {
  timer: {
    session: string        // type de session au démarrage (pomodoro, deep-work, study, creative)
    custom: number         // durée du mode « Perso » (minutes)
    pause: "auto" | number // durée des pauses
    autoBreak: boolean     // enchaîner la pause automatiquement
    sound: EndSound
    volume: number         // 0 → 1
  }
  restDays: number[]       // 1 = lundi … 7 = dimanche
  dayEnd: number           // 0 à 4 : heure à laquelle la journée se termine
  leaderboard: LeaderboardChoice
  reminder: { on: boolean; hour: number }
  tz?: string
  niveau?: "seconde" | "premiere" | "terminale" | "sup"   // classe de l'élève (fiches et programme proposés)
  controles?: Controle[]
}

export const DEFAULT_PREFS: Prefs = {
  timer: { session: "pomodoro", custom: 60, pause: "auto", autoBreak: true, sound: "carillon", volume: 0.7 },
  restDays: [],
  dayEnd: 0,
  leaderboard: "public",
  reminder: { on: false, hour: 18 },
}

const KEY = "kz-prefs"
const EVENT = "kz-prefs"

function merge(raw: any): Prefs {
  const r = raw && typeof raw === "object" ? raw : {}
  const t = r.timer && typeof r.timer === "object" ? r.timer : {}
  return {
    timer: { ...DEFAULT_PREFS.timer, ...t },
    restDays: Array.isArray(r.restDays) ? r.restDays.filter((d: any) => Number.isInteger(d) && d >= 1 && d <= 7).slice(0, 2) : [],
    dayEnd: Number.isInteger(r.dayEnd) ? Math.min(4, Math.max(0, r.dayEnd)) : 0,
    leaderboard: ["public", "sans_photo", "masque"].includes(r.leaderboard) ? r.leaderboard : "public",
    reminder: { ...DEFAULT_PREFS.reminder, ...(r.reminder && typeof r.reminder === "object" ? r.reminder : {}) },
    tz: typeof r.tz === "string" ? r.tz : undefined,
    niveau: ["seconde", "premiere", "terminale", "sup"].includes(r.niveau) ? r.niveau : undefined,
    controles: Array.isArray(r.controles) ? r.controles.filter(isControle).slice(0, 20).map((c: Controle) => ({
      id: c.id.slice(0, 40), subject: c.subject.slice(0, 40), name: c.name.slice(0, 80), date: c.date,
      ficheId: typeof c.ficheId === "string" ? c.ficheId.slice(0, 60) : null,
    })) : [],
  }
}

function isControle(c: any): c is Controle {
  return !!c && typeof c.id === "string" && typeof c.subject === "string" && typeof c.name === "string"
    && typeof c.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.date)
}

/** Préférences connues tout de suite (copie du navigateur) */
export function getPrefs(): Prefs {
  if (typeof window === "undefined") return DEFAULT_PREFS
  try { return merge(JSON.parse(localStorage.getItem(KEY) || "{}")) } catch { return DEFAULT_PREFS }
}

function cache(p: Prefs) {
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch {}
  window.dispatchEvent(new Event(EVENT))
}

function browserTz() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone } catch { return undefined }
}

/** Charge les préférences depuis la base (et met à jour le fuseau horaire si besoin) */
export async function loadPrefs(): Promise<Prefs> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return getPrefs()
  await queue // ne pas relire la base pendant qu'un enregistrement est en cours
  const { data } = await supabase.from("profiles").select("prefs").eq("id", user.id).single()
  const p = merge(data?.prefs)
  cache(p)
  const tz = browserTz()
  if (tz && tz !== p.tz) savePrefs({ tz }).catch(() => {})
  return p
}

/** Enregistre une partie des préférences */
export async function savePrefs(patch: Partial<Prefs>): Promise<Prefs> {
  const next = merge({ ...getPrefs(), ...patch, tz: patch.tz ?? getPrefs().tz ?? browserTz() })
  cache(next)
  // Les enregistrements partent l'un après l'autre, et chacun envoie la version la plus récente :
  // deux clics rapides ne peuvent plus s'écraser.
  const run = queue.then(async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error } = await supabase.from("profiles").update({ prefs: getPrefs() }).eq("id", user.id)
    if (error) throw error
  })
  queue = run.catch(() => {})
  await run
  return next
}
let queue: Promise<void> = Promise.resolve()

/** Préférences à jour en direct dans un composant */
export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const sync = () => setPrefs(getPrefs())
    sync()
    window.addEventListener(EVENT, sync)
    loadPrefs().then(p => { setPrefs(p); setReady(true) }).catch(() => setReady(true))
    return () => window.removeEventListener(EVENT, sync)
  }, [])
  return { prefs, ready }
}

// ─── Jours de repos et série ───────────────────────────────────────────────────

/** Jour de la semaine ISO (1 = lundi … 7 = dimanche) d'une date AAAA-MM-JJ */
function isoDow(day: string) {
  const [y, m, d] = day.split("-").map(Number)
  const w = new Date(y, m - 1, d).getDay()
  return w === 0 ? 7 : w
}

function addDays(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number)
  const dt = new Date(y, m - 1, d + n)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`
}

/** Série affichée : elle survit aux jours de repos, et tombe à 0 dès qu'un jour normal est raté */
export function effectiveStreak(streak: number, lastDay: string | null, today: string, restDays: number[]) {
  if (!lastDay || !streak) return 0
  if (lastDay === today) return streak
  if (lastDay > today) return streak
  let d = addDays(lastDay, 1)
  for (let i = 0; i < 8 && d < today; i++, d = addDays(d, 1)) {
    if (!restDays.includes(isoDow(d))) return 0
  }
  return d === today ? streak : 0
}

export function isRestDay(day: string, restDays: number[]) {
  return restDays.includes(isoDow(day))
}

export const WEEKDAYS = [
  { n: 1, short: "Lun", long: "lundi" }, { n: 2, short: "Mar", long: "mardi" },
  { n: 3, short: "Mer", long: "mercredi" }, { n: 4, short: "Jeu", long: "jeudi" },
  { n: 5, short: "Ven", long: "vendredi" }, { n: 6, short: "Sam", long: "samedi" },
  { n: 7, short: "Dim", long: "dimanche" },
]
