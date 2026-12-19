"use client"

// Fiches prêtes à réviser : écrites une fois par StudySeal (sans IA), rangées en base.
//   · le catalogue (titre, résumé, ce que contient la fiche) est lisible par tout élève connecté ;
//   · une fiche par matière a un aperçu court, offert pendant l'essai ;
//   · la fiche complète (fiches_contenu) n'est renvoyée par la base qu'après le paiement.
// Les textes arrivent déjà mis en forme (formules rendues par KaTeX au moment de l'import).

import { createClient } from "@/lib/supabase/client"

export type Niveau = "seconde" | "premiere" | "terminale"
export const NIVEAUX: { id: Niveau; label: string }[] = [
  { id: "seconde", label: "Seconde" },
  { id: "premiere", label: "Première" },
  { id: "terminale", label: "Terminale" },
]
export const niveauLabel = (n: string | null | undefined) => NIVEAUX.find(x => x.id === n)?.label ?? "Terminale"
export const isNiveau = (n: unknown): n is Niveau => n === "seconde" || n === "premiere" || n === "terminale"

export type Sommaire = { savoir: number; cles: number; methode: boolean; piege: boolean; exemple: boolean; quiz: number }
export type QA = { q: string; r: string }
export type Cle = { k: string; v: string }
export type FicheApercu = { idee: string; savoir: string[]; cles: Cle[]; quiz: QA[] }
export type FicheContenu = {
  idee: string
  savoir: string[]
  cles: Cle[]
  methode?: { titre: string; etapes: string[] }
  piege?: string
  exemple?: { enonce: string; solution: string }
  quiz: QA[]
  memo?: string
}
export type FicheMeta = {
  id: string; niveau: Niveau; matiere: string; ordre: number; titre: string; resume: string
  sommaire: Sommaire; apercu: FicheApercu | null
}

// Ordre d'affichage des matières, et leur couleur (repère visuel, toujours accompagné du nom)
const MATIERES: [string, string][] = [
  ["Maths", "#e0380d"], ["Physique-chimie", "#c27c0e"], ["SVT", "#2f9e6b"], ["Philosophie", "#9a5b00"],
  ["Français", "#c4280a"], ["SES", "#b8260a"], ["Histoire", "#8a5a2b"], ["Géographie", "#3f6f9e"],
  ["HGGSP", "#6b5b4b"], ["Enseignement scientifique", "#2b7a78"], ["SNT", "#56514b"], ["Grand oral", "#d42f0b"],
]
export const couleurMatiere = (m: string) => MATIERES.find(x => x[0] === m)?.[1] ?? "#8a847c"
export const rangMatiere = (m: string) => { const i = MATIERES.findIndex(x => x[0] === m); return i < 0 ? 99 : i }

/** Ce que contient la fiche complète, en clair (pour le verrou et les cartes) */
export function sommaireTexte(s: Sommaire, court = false): string[] {
  const out: string[] = []
  if (s.savoir) out.push(`${s.savoir} points à savoir`)
  if (s.cles) out.push(court ? `${s.cles} clé${s.cles > 1 ? "s" : ""}` : `${s.cles} ${s.cles > 1 ? "formules et repères" : "formule ou repère"}`)
  if (s.methode) out.push("la méthode")
  if (s.piege) out.push(court ? "le piège" : "le piège à éviter")
  if (s.exemple) out.push(court ? "un exemple" : "un exemple corrigé")
  if (s.quiz) out.push(`${s.quiz} questions`)
  return out
}

const META = "id, niveau, matiere, ordre, titre, resume, sommaire, apercu"

/** Les fiches d'un niveau, triées par matière puis dans l'ordre du programme */
export async function listFiches(niveau: Niveau): Promise<FicheMeta[]> {
  const supabase = createClient()
  const { data, error } = await supabase.from("fiches").select(META).eq("niveau", niveau)
  if (error) throw error
  return ((data ?? []) as FicheMeta[]).sort((a, b) => rangMatiere(a.matiere) - rangMatiere(b.matiere) || a.matiere.localeCompare(b.matiere) || a.ordre - b.ordre)
}

/** Une fiche : son en-tête, ses voisines dans la matière, et son contenu si l'élève a payé */
export async function getFiche(id: string, paid: boolean) {
  const supabase = createClient()
  const { data: meta, error } = await supabase.from("fiches").select(META).eq("id", id).maybeSingle()
  if (error) throw error
  if (!meta) return null
  const m = meta as FicheMeta
  const [{ data: soeurs }, contenu] = await Promise.all([
    supabase.from("fiches").select("id, titre, ordre, apercu").eq("niveau", m.niveau).eq("matiere", m.matiere),
    paid
      ? supabase.from("fiches_contenu").select("contenu").eq("fiche_id", id).maybeSingle().then(r => (r.data?.contenu ?? null) as FicheContenu | null)
      : Promise.resolve(null),
  ])
  const list = ((soeurs ?? []) as { id: string; titre: string; ordre: number; apercu: unknown }[]).sort((a, b) => a.ordre - b.ordre)
  const i = list.findIndex(x => x.id === id)
  return {
    meta: m, contenu,
    total: list.length, index: i + 1,
    prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null,
    offerteId: list.find(x => x.apercu)?.id ?? null,
  }
}

/** Pour relier un chapitre du programme à sa fiche : « matière|titre » → id de la fiche */
export async function ficheIndex(): Promise<Map<string, string>> {
  const supabase = createClient()
  const { data, error } = await supabase.from("fiches").select("id, matiere, titre")
  if (error) throw error
  return new Map((data ?? []).map(f => [`${f.matiere}|${f.titre}`, f.id as string]))
}
