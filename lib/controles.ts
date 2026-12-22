"use client"

// « Contrôle demain » : l'élève donne le chapitre et la date, StudySeal pose les étapes
// jusqu'au jour J (fiche et questions le premier soir, rappels espacés, 5 minutes le matin même).
// Une étape est cochée toute seule dès que le chapitre a été revu ce jour-là, quelle que soit la façon.

import type { Chapter } from "@/lib/memoire"
import { getPrefs, savePrefs, type Controle } from "@/lib/prefs"

export type { Controle }
export type EtapeKind = "fiche" | "quiz" | "rappel"
export type Etape = { day: string; offset: number; kind: EtapeKind; titre: string; detail: string }
export type EtatEtape = "fait" | "aujourdhui" | "a-venir" | "passe"

const DAY = 86_400_000

/** Date du jour dans le fuseau de l'élève, AAAA-MM-JJ */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}
export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number)
  return today(new Date(y, m - 1, d + n))
}
/** Nombre de jours entre deux dates (b - a) */
export function diffDays(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number), [y2, m2, d2] = b.split("-").map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / DAY)
}

/** « ce soir », « demain », « jeudi 24 décembre » */
export function quand(day: string, ref = today()): string {
  const n = diffDays(ref, day)
  if (n === 0) return "aujourd'hui"
  if (n === 1) return "demain"
  if (n === -1) return "hier"
  const [y, m, d] = day.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
}

/**
 * Les étapes jusqu'au contrôle. Les rappels s'espacent puis se resserrent avant le jour J :
 * c'est l'effort de se souvenir, répété au bon moment, qui fait tenir le chapitre.
 */
export function planControle(c: Controle, ref = today()): Etape[] {
  const D = diffDays(ref, c.date)
  if (D < 0) return []
  const offsets = D === 0 ? [0] : D === 1 ? [0, 1] : D === 2 ? [0, 1, 2] : D < 10 ? [0, Math.floor(D / 2), D - 1, D] : [0, D - 7, D - 3, D - 1, D]
  const uniq = [...new Set(offsets)].sort((a, b) => a - b)
  return uniq.map(o => {
    const day = addDays(ref, o)
    if (o === D) return { day, offset: o, kind: "rappel" as const, titre: "Rappel express, le matin", detail: "5 minutes avant le cours : les questions de mémoire, puis tu vérifies." }
    if (o === 0) return { day, offset: o, kind: "fiche" as const, titre: c.ficheId ? "La fiche, puis Teste-toi" : "Revoir le cours", detail: c.ficheId ? "Lis la fiche (10 min), puis réponds aux questions sans regarder." : "25 minutes sur ton cours, puis écris de mémoire ce que tu retiens." }
    if (o === D - 1) return { day, offset: o, kind: "quiz" as const, titre: "La veille : dernière interro", detail: "Les questions sans relire avant. Relis seulement ce que tu as raté." }
    return { day, offset: o, kind: "quiz" as const, titre: "Interro sur le chapitre", detail: "5 minutes de questions : un rappel espacé pour que ça tienne." }
  })
}

/** Le chapitre du programme qui correspond au contrôle */
export function chapitreDe(c: Controle, chapters: Chapter[]): Chapter | null {
  return chapters.find(ch => ch.subject === c.subject && ch.name === c.name) ?? null
}

/** Une étape est faite si le chapitre a été revu ce jour-là. On ne garde que la dernière révision :
 *  une étape passée sans trace n'est pas forcément manquée, on la montre simplement comme passée. */
export function etatEtape(e: Etape, ch: Chapter | null, ref = today()): EtatEtape {
  const revu = ch?.last_reviewed ? today(new Date(ch.last_reviewed)) : null
  if (revu === e.day) return "fait"
  if (e.day === ref) return "aujourdhui"
  return e.day > ref ? "a-venir" : "passe"
}

/** Lien de l'étape : la fiche, l'interro du chapitre, ou une séance Focus si le chapitre n'a pas de fiche */
export function lienEtape(e: Etape, c: Controle, ch: Chapter | null): { href: string; cta: string } {
  if (e.kind === "fiche") return c.ficheId ? { href: `/fiches/${c.ficheId}`, cta: "Ouvrir la fiche" } : { href: ch ? `/focus?chapitre=${ch.id}` : "/focus", cta: "Réviser 25 min" }
  const q = c.ficheId ? `fiche=${c.ficheId}` : ch ? `chapitre=${ch.id}` : ""
  return { href: `/interro?${q}`, cta: e.kind === "rappel" ? "Rappel 5 min" : "Lancer l'interro" }
}

/** Les contrôles à venir, du plus proche au plus lointain */
export function aVenir(list: Controle[] | undefined, ref = today()): Controle[] {
  return (list ?? []).filter(c => c.date >= ref).sort((a, b) => a.date.localeCompare(b.date))
}

export async function ajouterControle(c: Omit<Controle, "id">) {
  const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  // On en profite pour oublier les contrôles passés depuis plus d'une semaine
  const garde = (getPrefs().controles ?? []).filter(x => x.date >= addDays(today(), -7))
  await savePrefs({ controles: [...garde, { ...c, id }] })
  return id
}

export async function retirerControle(id: string) {
  await savePrefs({ controles: (getPrefs().controles ?? []).filter(x => x.id !== id) })
}
