"use client"

// Fiches de révision : paquets, fiches et répétition espacée.
// Le calcul de la prochaine révision et l'XP sont faits par le serveur (review_card).

import { createClient } from "@/lib/supabase/client"
import { localDay, XP_EVENT, type XpResult } from "@/lib/xp"

export type Deck = { id: string; name: string; subject: string | null; created_at: string }
export type Card = {
  id: string; deck_id: string; front: string; back: string
  due: string; interval_days: number; ease: number; reps: number; lapses: number
}
export type DeckStats = Deck & { total: number; due: number; learned: number }

/** 0 = à revoir · 1 = difficile · 2 = bien · 3 = facile */
export type Grade = 0 | 1 | 2 | 3

const CARD_COLS = "id, deck_id, front, back, due, interval_days, ease, reps, lapses"

export async function getDecks(): Promise<DeckStats[]> {
  const supabase = createClient()
  const [{ data: decks }, { data: cards }] = await Promise.all([
    supabase.from("decks").select("id, name, subject, created_at").order("created_at", { ascending: false }),
    supabase.from("cards").select("deck_id, due, reps"),
  ])
  const today = localDay()
  return (decks ?? []).map(d => {
    const mine = (cards ?? []).filter(c => c.deck_id === d.id)
    return {
      ...(d as Deck),
      total: mine.length,
      due: mine.filter(c => c.due <= today).length,
      learned: mine.filter(c => c.reps >= 2).length,
    }
  })
}

/** Nombre de fiches à revoir aujourd'hui, tous paquets confondus */
export async function countDueCards(): Promise<number> {
  const supabase = createClient()
  const { count } = await supabase.from("cards").select("id", { count: "exact", head: true }).lte("due", localDay())
  return count ?? 0
}

export async function createDeck(name: string, subject: string | null): Promise<Deck | null> {
  const supabase = createClient()
  const { data, error } = await supabase.from("decks")
    .insert({ name: name.trim().slice(0, 60), subject: subject?.trim().slice(0, 40) || null })
    .select("id, name, subject, created_at").single()
  if (error) { console.error(error); return null }
  return data as Deck
}

export async function renameDeck(id: string, name: string, subject: string | null) {
  const supabase = createClient()
  await supabase.from("decks").update({ name: name.trim().slice(0, 60), subject: subject?.trim() || null }).eq("id", id)
}

export async function deleteDeck(id: string) {
  const supabase = createClient()
  await supabase.from("decks").delete().eq("id", id)
}

export async function getCards(deckId: string): Promise<Card[]> {
  const supabase = createClient()
  const { data } = await supabase.from("cards").select(CARD_COLS).eq("deck_id", deckId).order("created_at")
  return (data ?? []) as Card[]
}

/** Fiches à revoir aujourd'hui (un paquet, ou tous si deckId est vide) */
export async function getDueCards(deckId?: string): Promise<Card[]> {
  const supabase = createClient()
  let q = supabase.from("cards").select(CARD_COLS).lte("due", localDay()).order("due").limit(200)
  if (deckId) q = q.eq("deck_id", deckId)
  const { data } = await q
  return (data ?? []) as Card[]
}

export async function addCard(deckId: string, front: string, back: string): Promise<Card | null> {
  const supabase = createClient()
  const { data, error } = await supabase.from("cards")
    .insert({ deck_id: deckId, front: front.trim().slice(0, 500), back: back.trim().slice(0, 1000) })
    .select(CARD_COLS).single()
  if (error) { console.error(error); return null }
  return data as Card
}

export async function updateCard(id: string, front: string, back: string) {
  const supabase = createClient()
  await supabase.from("cards").update({ front: front.trim().slice(0, 500), back: back.trim().slice(0, 1000) }).eq("id", id)
}

export async function deleteCard(id: string) {
  const supabase = createClient()
  await supabase.from("cards").delete().eq("id", id)
}

/**
 * Importe des fiches collées en texte : une fiche par ligne,
 * recto et verso séparés par « ; », une tabulation ou « - ».
 */
export function parseBulk(text: string): { front: string; back: string }[] {
  return text.split(/\r?\n/).map(line => {
    const m = line.match(/^(.+?)\s*(?:\t|;| - | – | : )\s*(.+)$/)
    if (!m) return null
    const front = m[1].trim(), back = m[2].trim()
    return front && back ? { front, back } : null
  }).filter((x): x is { front: string; back: string } => x !== null).slice(0, 200)
}

export async function addCards(deckId: string, items: { front: string; back: string }[]) {
  if (!items.length) return 0
  const supabase = createClient()
  const { error } = await supabase.from("cards").insert(
    items.map(i => ({ deck_id: deckId, front: i.front.slice(0, 500), back: i.back.slice(0, 1000) })),
  )
  if (error) { console.error(error); return 0 }
  return items.length
}

export type ReviewResult = XpResult & { due?: string; interval?: number }

export async function reviewCard(id: string, grade: Grade): Promise<ReviewResult | null> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc("review_card", { p_card: id, p_grade: grade, p_today: localDay() })
  if (error) { console.error(error); return null }
  return data as ReviewResult
}

/** Annonce l'XP gagnée sur toute une session de révision (un seul message) */
export function announceReviewXp(total: number, last: XpResult | null, leveledTo: number | null) {
  if (total <= 0 || typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(XP_EVENT, {
    detail: { ...(last ?? {}), awarded: total, leveled_up: leveledTo !== null, level: leveledTo ?? last?.level, label: "Révision terminée" },
  }))
  window.dispatchEvent(new Event("focusSessionCompleted"))
}

/** Libellé lisible de la prochaine révision */
export function intervalLabel(days: number) {
  if (days <= 0) return "aujourd'hui"
  if (days === 1) return "demain"
  if (days < 30) return `dans ${days} j`
  if (days < 365) return `dans ${Math.round(days / 30)} mois`
  return "dans 1 an"
}
