// ─── XP côté client ────────────────────────────────────────────────────────────
// Tout le calcul est fait par des fonctions Supabase (voir supabase/migrations).
// Le navigateur se contente de demander « j'ai fini ceci » ; le serveur vérifie
// et décide combien d'XP accorder. Impossible donc de s'en donner à la main.

import { createClient } from "@/lib/supabase/client"
import { getPrefs } from "@/lib/prefs"

export type XpResult = {
  awarded: number
  reason?: string
  level?: number
  xp?: number
  xp_to_next_level?: number
  leveled_up?: boolean
  previous_level?: number
  streak?: number
  multiplier?: number
  session_id?: string
}

export type XpSource = "task" | "habit" | "daily" | "journal" | "goal_step"

/** Date d'un instant dans le fuseau de l'utilisateur, au format AAAA-MM-JJ.
 *  Sans argument : la « journée de révision » en cours, qui peut se terminer après minuit
 *  si l'élève l'a choisi (ex. une session à 1 h du matin compte pour la veille). */
export function localDay(d?: Date): string {
  if (!d) d = new Date(Date.now() - getPrefs().dayEnd * 3600_000)
  return calendarDay(d)
}

/** Jour de révision auquel appartient un instant donné (tient compte de la fin de journée choisie) */
export function studyDay(at: Date | string): string {
  const t = typeof at === "string" ? new Date(at) : at
  return calendarDay(new Date(t.getTime() - getPrefs().dayEnd * 3600_000))
}

function calendarDay(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export const XP_EVENT = "ff:xp"
export const XP_ERROR_EVENT = "ff:xp-error"

function announce(result: XpResult, label: string) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(XP_EVENT, { detail: { ...result, label } }))
  if (result.awarded > 0) window.dispatchEvent(new Event("focusSessionCompleted"))
}

function announceError(message: string) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(XP_ERROR_EVENT, { detail: { message } }))
}

const LABELS: Record<XpSource, string> = {
  task: "Tâche terminée",
  habit: "Habitude cochée",
  daily: "Tâche du jour",
  journal: "Journal du jour",
  goal_step: "Étape d'objectif",
}

/** Demande au serveur l'XP d'une action terminée. Sans effet si déjà récompensée. */
export async function awardXP(source: XpSource, refId: string): Promise<XpResult | null> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("award_xp", {
    p_source: source, p_ref: refId, p_today: localDay(),
  })
  if (error) { console.error(error); return null }
  const result = data as XpResult
  if (result.awarded > 0) announce(result, LABELS[source])
  return result
}

/** Enregistre une session de focus terminée et renvoie l'XP gagnée. */
export async function completeFocusSession(
  type: string, durationMin: number, subject?: string, distracted = false,
): Promise<XpResult | null> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("complete_focus_session", {
    p_type: type, p_duration: Math.round(durationMin), p_today: localDay(), p_subject: subject || null, p_distracted: distracted,
  })
  if (error) {
    console.error(error)
    const msg = error.message.includes("rapprochée")
      ? "Session non comptée : elle chevauche la précédente."
      : error.message.includes("plafond")
        ? "Plafond de 16 h de focus par jour atteint. Va dormir 😴"
        : "La session n'a pas pu être enregistrée. Vérifie ta connexion."
    announceError(msg)
    return null
  }
  const result = data as XpResult
  announce(result, "Session de focus")
  return result
}

// ─── Quêtes du jour ─────────────────────────────────────────────────────────────
export type QuestId = "focus_2x25" | "focus_90" | "tasks_3" | "habit_1" | "journal_1"

export const QUESTS: { id: QuestId; title: string; emoji: string; target: number; unit: string; xp: number }[] = [
  { id: "focus_2x25", title: "Fais 2 sessions d'au moins 25 min", emoji: "⏱️", target: 2,  unit: "sessions", xp: 40 },
  { id: "focus_90",   title: "Cumule 90 min de focus",            emoji: "🔥", target: 90, unit: "min",      xp: 50 },
  { id: "tasks_3",    title: "Termine 3 tâches",                  emoji: "✅", target: 3,  unit: "tâches",   xp: 30 },
  { id: "habit_1",    title: "Coche une habitude",                emoji: "🌱", target: 1,  unit: "habitude", xp: 15 },
  { id: "journal_1",  title: "Écris dans ton carnet du soir",            emoji: "📝", target: 1,  unit: "entrée",   xp: 15 },
]

export type QuestState = { day: string; progress: Record<QuestId, number>; claimed: string[] }

export async function getDailyQuests(): Promise<QuestState | null> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("get_daily_quests", { p_today: localDay() })
  if (error) { console.error(error); return null }
  return data as QuestState
}

export async function claimQuest(id: QuestId): Promise<XpResult | null> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("claim_quest", { p_quest: id, p_today: localDay() })
  if (error) { console.error(error); return null }
  const result = data as XpResult
  if (result.awarded > 0) announce(result, "Quête accomplie")
  return result
}

/** Multiplicateur affiché à l'utilisateur (même règle que le serveur) */
export function streakMultiplier(streak: number): number {
  return Math.min(1.5, 1 + 0.1 * Math.floor(streak / 7))
}
