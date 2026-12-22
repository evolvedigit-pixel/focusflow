"use client"

// Se tester nourrit la mémoire : chaque réponse notée par l'élève (je savais, j'hésitais,
// je ne savais pas) devient une révision du chapitre dans le moteur de lib/memoire.ts.
// Tout est calculé, sans IA.

import { type Chapter, type Rating, isSealed, nextStability } from "@/lib/memoire"
import { getProgramme, addChapters, reviewChapter } from "@/lib/programme"

export type Reponse = "pas" | "hesitais" | "savais"
export const REPONSES: { id: Reponse; label: string; court: string }[] = [
  { id: "pas", label: "Je ne savais pas", court: "Non" },
  { id: "hesitais", label: "J'hésitais", court: "À moitié" },
  { id: "savais", label: "Je savais", court: "Oui" },
]

/** Part des questions sues (une hésitation compte pour moitié), de 0 à 1 */
export function scoreOf(r: Reponse[]): number {
  if (!r.length) return 0
  return r.reduce((a, x) => a + (x === "savais" ? 1 : x === "hesitais" ? 0.5 : 0), 0) / r.length
}

/** La note de révision qui en découle. Une seule question ne suffit pas pour « facile » : on reste prudent. */
export function ratingFrom(r: Reponse[]): Rating {
  const s = scoreOf(r)
  if (s >= 0.85 && r.length >= 2) return "facile"
  if (s >= 0.5) return "moyen"
  return "dur"
}

/** Dans combien de jours le chapitre repasse sous 80 % retenu (le moment de le revoir) */
export function joursAvantRappel(stability: number): number {
  return Math.max(1, Math.round(-stability * Math.log(0.8)))
}

/** Même calcul pour un chapitre pas encore dans le programme, s'il y entrait maintenant */
export function joursSiAjoute(r: Reponse[]): number {
  return joursAvantRappel(nextStability({ stability: 0, last_reviewed: null }, ratingFrom(r)))
}

/** Une révision par demi-heure au plus : refaire le même quiz tout de suite ne gonfle pas la mémoire */
export const PAUSE_MIN = 30
export function dejaCompte(ch: Pick<Chapter, "last_reviewed">, now = Date.now()): boolean {
  return !!ch.last_reviewed && now - Date.parse(ch.last_reviewed) < PAUSE_MIN * 60_000
}

export type Bilan =
  | { etat: "note"; chapter: Chapter; rating: Rating; jours: number; scelle: boolean }
  | { etat: "deja"; chapter: Chapter }
  | { etat: "hors"; jours: number }

/** Retrouve le chapitre de l'élève qui correspond à « matière + titre » */
export function trouver(chapters: Chapter[], subject: string, name: string) {
  return chapters.find(c => c.subject === subject && c.name === name) ?? null
}

/**
 * Enregistre le résultat d'un quiz dans la mémoire du chapitre.
 * Si le chapitre n'est pas dans le programme, rien n'est écrit sans l'accord de l'élève
 * (sauf ajouter = true, quand il a touché « Ajouter à mon programme »).
 */
export async function noterQuiz(subject: string, name: string, reponses: Reponse[], opts: { chapters?: Chapter[]; ajouter?: boolean } = {}): Promise<Bilan> {
  const chapters = opts.chapters ?? (await getProgramme())?.chapters ?? []
  let ch = trouver(chapters, subject, name)
  if (!ch) {
    if (!opts.ajouter) return { etat: "hors", jours: joursSiAjoute(reponses) }
    ;[ch] = await addChapters([{ subject, name, level: "pasvu" }])
  }
  if (dejaCompte(ch)) return { etat: "deja", chapter: ch }
  const rating = ratingFrom(reponses)
  const u = await reviewChapter(ch, rating)
  return { etat: "note", chapter: u, rating, jours: joursAvantRappel(u.stability), scelle: isSealed(u) && !isSealed(ch) }
}

export function dansJours(n: number) {
  return n <= 1 ? "demain" : `dans ${n} jours`
}
