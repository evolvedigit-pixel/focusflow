"use client"

// Matières, objectif hebdomadaire et examens de l'étudiant, enregistrés dans Supabase.
// Les anciennes valeurs gardées dans le navigateur (ff-subjects, ff-weekly-goal, ff-exam)
// sont reprises automatiquement la première fois.

import { createClient } from "@/lib/supabase/client"
import { localDay } from "@/lib/xp"

export type Exam = { id: string; name: string; date: string; subject: string | null }
export type StudyProfile = { subjects: string[]; weeklyGoal: number; exams: Exam[] }

export const STUDY_EVENT = "kz-study"
const announce = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event(STUDY_EVENT)) }

function readLocal<T>(key: string): T | null {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : null } catch { return null }
}

async function userId() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, uid: user?.id ?? null }
}

export async function getStudyProfile(): Promise<StudyProfile | null> {
  const { supabase, uid } = await userId()
  if (!uid) return null
  const [{ data: p }, { data: e }] = await Promise.all([
    supabase.from("profiles").select("subjects, weekly_goal_hours").eq("id", uid).single(),
    supabase.from("exams").select("id, name, date, subject").gte("date", localDay()).order("date"),
  ])
  let subjects: string[] = p?.subjects ?? []
  let weeklyGoal: number = p?.weekly_goal_hours ?? 10
  let exams: Exam[] = (e ?? []) as Exam[]

  // Reprise des anciennes valeurs locales
  const localSubjects = readLocal<string[]>("ff-subjects")
  const localGoal = Number(readLocal<number>("ff-weekly-goal"))
  const localExam = readLocal<{ name: string; date: string }>("ff-exam")
  const patch: Record<string, unknown> = {}
  if (subjects.length === 0 && localSubjects?.length) { subjects = localSubjects.slice(0, 20); patch.subjects = subjects }
  if (weeklyGoal === 10 && localGoal > 0 && localGoal !== 10) { weeklyGoal = Math.min(80, localGoal); patch.weekly_goal_hours = weeklyGoal }
  if (Object.keys(patch).length) await supabase.from("profiles").update(patch).eq("id", uid)
  if (exams.length === 0 && localExam?.date && localExam.date >= localDay()) {
    const { data } = await supabase.from("exams").insert({ name: localExam.name || "Examens", date: localExam.date }).select("id, name, date, subject").single()
    if (data) exams = [data as Exam]
  }
  try { localStorage.removeItem("ff-exam") } catch {}
  return { subjects, weeklyGoal, exams }
}

export async function saveSubjects(subjects: string[]) {
  const { supabase, uid } = await userId()
  if (!uid) return
  const clean = [...new Set(subjects.map(s => s.trim().slice(0, 40)).filter(Boolean))].slice(0, 20)
  await supabase.from("profiles").update({ subjects: clean }).eq("id", uid)
  try { localStorage.setItem("ff-subjects", JSON.stringify(clean)) } catch {}
  announce()
}

/** Ajoute une matière en tête de liste si elle n'y est pas encore */
export async function rememberSubject(subject: string, current: string[]) {
  const s = subject.trim()
  if (!s || current.some(x => x.toLowerCase() === s.toLowerCase())) return current
  const next = [s, ...current].slice(0, 20)
  await saveSubjects(next)
  return next
}

export async function saveWeeklyGoal(hours: number) {
  const { supabase, uid } = await userId()
  if (!uid) return
  const h = Math.min(80, Math.max(1, Math.round(hours)))
  await supabase.from("profiles").update({ weekly_goal_hours: h }).eq("id", uid)
  try { localStorage.setItem("ff-weekly-goal", String(h)) } catch {}
  announce()
}

export async function addExam(exam: { name: string; date: string; subject?: string | null }) {
  const supabase = createClient()
  const { data, error } = await supabase.from("exams")
    .insert({ name: exam.name.trim().slice(0, 80) || "Examen", date: exam.date, subject: exam.subject?.trim() || null })
    .select("id, name, date, subject").single()
  if (error) throw error
  announce()
  return data as Exam
}

export async function deleteExam(id: string) {
  const supabase = createClient()
  await supabase.from("exams").delete().eq("id", id)
  announce()
}

/** Nombre de jours avant une date (0 = aujourd'hui) */
export function daysUntil(date: string) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  return Math.round((new Date(date + "T00:00:00").getTime() - today.getTime()) / 86400000)
}

// ─── Planning de révision automatique ────────────────────────────────────────
export type PlannedSlot = { title: string; subject: string; day: number; start_hour: number; duration: number }

/**
 * Répartit l'objectif d'heures sur les jours restants de la semaine.
 * Les matières dont l'examen approche (moins de 3 semaines) reçoivent plus de créneaux.
 * Les créneaux déjà occupés dans le planning sont évités.
 */
export function buildRevisionPlan(opts: {
  subjects: string[]; exams: Exam[]; weeklyGoal: number; weekStart: string
  existing: { day: number; start_hour: number; duration: number }[]; now?: Date
}): PlannedSlot[] {
  const now = opts.now ?? new Date()
  const subjects = opts.subjects.length ? opts.subjects : ["Révisions"]
  const monday = new Date(opts.weekStart + "T00:00:00")
  const todayIdx = Math.floor((new Date(now.toDateString()).getTime() - monday.getTime()) / 86400000)
  const firstDay = Math.max(0, todayIdx)
  if (firstDay > 6) return []

  // Poids de chaque matière selon la proximité de son examen
  const weight: Record<string, number> = Object.fromEntries(subjects.map(s => [s, 1]))
  for (const ex of opts.exams) {
    const d = daysUntil(ex.date)
    if (d < 0 || d > 21) continue
    const boost = 1 + (21 - d) / 7
    const targets = ex.subject && subjects.some(s => s.toLowerCase() === ex.subject!.toLowerCase())
      ? subjects.filter(s => s.toLowerCase() === ex.subject!.toLowerCase()) : subjects
    for (const s of targets) weight[s] += boost
  }

  // Créneaux de 50 min ; on vise l'objectif hebdo réparti sur 7 jours
  const BLOCK = 50 / 60
  const perDay = Math.max(1, Math.round((opts.weeklyGoal / 7) / BLOCK))
  const candidates = [17, 18, 19.25, 10, 14, 15.25, 20.5, 9]
  const busy = (day: number, start: number, dur: number) =>
    opts.existing.some(t => t.day === day && start < t.start_hour + t.duration && t.start_hour < start + dur)

  const given: Record<string, number> = Object.fromEntries(subjects.map(s => [s, 0]))
  const slots: PlannedSlot[] = []
  for (let day = firstDay; day <= 6; day++) {
    let placed = 0
    for (const h of candidates) {
      if (placed >= perDay) break
      if (day === todayIdx && h <= now.getHours() + now.getMinutes() / 60) continue
      if (busy(day, h, BLOCK) || slots.some(s => s.day === day && h < s.start_hour + s.duration && s.start_hour < h + BLOCK)) continue
      // matière la plus « en retard » par rapport à son poids
      const subject = subjects.reduce((best, s) => (given[s] / weight[s] < given[best] / weight[best] ? s : best), subjects[0])
      given[subject]++
      slots.push({ title: `Révision · ${subject}`, subject, day, start_hour: h, duration: Math.round(BLOCK * 100) / 100 })
      placed++
    }
  }
  return slots
}
