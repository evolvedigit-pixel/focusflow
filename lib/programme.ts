"use client"

// Lecture et écriture du programme de l'élève (table chapters + profil).

import { createClient } from "@/lib/supabase/client"
import { type Chapter, type Rating, nextStability, START } from "@/lib/memoire"

export type Programme = { examDate: string | null; dailyMinutes: number; chapters: Chapter[] }
export type Level = keyof typeof START

async function ctx() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return { supabase, uid: user?.id ?? null }
}

export async function getProgramme(): Promise<Programme | null> {
  const { supabase, uid } = await ctx()
  if (!uid) return null
  const [{ data: p }, { data: c, error }] = await Promise.all([
    supabase.from("profiles").select("exam_date, daily_minutes").eq("id", uid).single(),
    supabase.from("chapters").select("id, subject, name, stability, last_reviewed, reviews").order("created_at"),
  ])
  if (error) throw error
  return {
    examDate: p?.exam_date ?? null,
    dailyMinutes: p?.daily_minutes ?? 50,
    chapters: (c ?? []).map(x => ({ ...x, stability: Number(x.stability) })) as Chapter[],
  }
}

export async function saveSettings(examDate: string | null, dailyMinutes: number) {
  const { supabase, uid } = await ctx()
  if (!uid) return
  const { error } = await supabase.from("profiles").update({ exam_date: examDate, daily_minutes: dailyMinutes }).eq("id", uid)
  if (error) throw error
}

export async function addChapters(rows: { subject: string; name: string; level: Level }[]) {
  const { supabase } = await ctx()
  const now = Date.now()
  const { data, error } = await supabase.from("chapters").insert(rows.map(r => {
    const s = START[r.level]
    return {
      subject: r.subject.trim().slice(0, 40), name: r.name.trim().slice(0, 80), stability: s.stability,
      last_reviewed: s.daysAgo == null ? null : new Date(now - s.daysAgo * 86_400_000).toISOString(), reviews: 0,
    }
  })).select("id, subject, name, stability, last_reviewed, reviews")
  if (error) throw error
  return (data ?? []).map(x => ({ ...x, stability: Number(x.stability) })) as Chapter[]
}

export async function reviewChapter(ch: Chapter, rating: Rating): Promise<Chapter> {
  const { supabase } = await ctx()
  const now = Date.now()
  const next = { stability: nextStability(ch, rating, now), last_reviewed: new Date(now).toISOString(), reviews: ch.reviews + 1 }
  const { error } = await supabase.from("chapters").update(next).eq("id", ch.id)
  if (error) throw error
  return { ...ch, ...next }
}

export async function deleteChapter(id: string) {
  const { supabase } = await ctx()
  const { error } = await supabase.from("chapters").delete().eq("id", id)
  if (error) throw error
}
