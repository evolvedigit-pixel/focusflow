// Moteur de mémoire de StudySeal : tout est calculé, aucune IA.
//
// Chaque chapitre a une « stabilité » S (en jours). La part qu'on en retient
// suit la courbe d'oubli : R = exp(-jours écoulés / S).
// Réviser au bon moment fait grandir S : on oublie de moins en moins vite.

export type Chapter = {
  id: string
  subject: string
  name: string
  stability: number            // jours
  last_reviewed: string | null // ISO ; null = jamais travaillé
  reviews: number
}

export type Rating = "dur" | "moyen" | "facile"
export type MemState = "solide" | "fragile" | "oublie" | "nouveau"

const DAY = 86_400_000
const MAX_STABILITY = 240

export function retention(ch: Pick<Chapter, "stability" | "last_reviewed">, now = Date.now()): number {
  if (!ch.last_reviewed) return 0
  const days = Math.max(0, (now - Date.parse(ch.last_reviewed)) / DAY)
  return Math.exp(-days / Math.max(0.5, ch.stability))
}

export function memState(ch: Pick<Chapter, "stability" | "last_reviewed">, now = Date.now()): MemState {
  if (!ch.last_reviewed) return "nouveau"
  const r = retention(ch, now)
  return r >= 0.8 ? "solide" : r >= 0.5 ? "fragile" : "oublie"
}

/**
 * Le sceau : un chapitre est « scellé » quand il tient plus d'une semaine sans rappel
 * au-dessus de 80 % retenu : exp(-7 / S) ≥ 0,8, soit S ≥ 7 / ln(1,25) ≈ 31,4 jours.
 * Le sceau pâlit si on laisse le chapitre s'effacer sous 80 %.
 */
export const SEAL_STABILITY = 31.4
export function isSealed(ch: Pick<Chapter, "stability" | "last_reviewed">, now = Date.now()): boolean {
  return !!ch.last_reviewed && ch.stability >= SEAL_STABILITY && retention(ch, now) >= 0.8
}
/** Combien de révisions « moyennes » au bon moment il reste avant le sceau (estimation) */
export function reviewsToSeal(ch: Pick<Chapter, "stability" | "last_reviewed">): number {
  let s = ch.last_reviewed ? ch.stability : 0, n = 0
  while (s < SEAL_STABILITY && n < 8) { s = s === 0 ? 3 : s * 1.5; n++ }
  return n
}
/** Mémoire moyenne du programme, en % (les chapitres jamais vus comptent pour 0) */
export function memoryAvg(chapters: Pick<Chapter, "stability" | "last_reviewed">[], now = Date.now()): number {
  if (!chapters.length) return 0
  return Math.round(chapters.reduce((a, c) => a + retention(c, now), 0) / chapters.length * 100)
}

export const STATE_LABEL: Record<MemState, string> = {
  solide: "Solide", fragile: "À revoir", oublie: "En train de s'effacer", nouveau: "Pas encore vu",
}

/** Nouvelle stabilité après une révision. Plus on avait oublié, plus la révision consolide (effet d'espacement). */
export function nextStability(ch: Pick<Chapter, "stability" | "last_reviewed">, rating: Rating, now = Date.now()): number {
  if (!ch.last_reviewed) return rating === "facile" ? 6 : rating === "moyen" ? 3 : 1.2
  const forgot = 1 - retention(ch, now)
  const s = ch.stability
  const next = rating === "dur" ? Math.max(1, s * 0.6)
    : rating === "moyen" ? s * (1.3 + 0.8 * forgot)
    : s * (1.9 + 1.2 * forgot)
  return Math.min(MAX_STABILITY, Math.round(next * 100) / 100)
}

/** Stabilité de départ quand l'élève dit où il en est sur un chapitre */
export const START: Record<"maitrise" | "moyen" | "pasvu", { stability: number; daysAgo: number | null }> = {
  maitrise: { stability: 12, daysAgo: 3 },
  moyen: { stability: 4, daysAgo: 4 },
  pasvu: { stability: 1, daysAgo: null },
}

export function daysUntil(date: string | null | undefined, now = Date.now()): number | null {
  if (!date) return null
  return Math.ceil((Date.parse(date + "T08:00:00") - now) / DAY)
}

/** Urgence d'un chapitre : ce qu'on a perdu × proximité de l'examen */
export function priority(ch: Chapter, examDate: string | null, now = Date.now()): number {
  const need = ch.last_reviewed ? 1 - retention(ch, now) : 0.85
  const left = daysUntil(examDate, now)
  const urgency = left == null ? 1 : Math.min(3, Math.max(0.6, 30 / Math.max(1, left)))
  return need * urgency
}

export const BLOCK = 25 // minutes par chapitre

/** Le plan du jour : les chapitres les plus urgents qui tiennent dans le temps choisi */
export function planToday(chapters: Chapter[], minutes: number, examDate: string | null, now = Date.now()): Chapter[] {
  const slots = Math.max(1, Math.floor(minutes / BLOCK))
  return chapters
    .filter(c => !c.last_reviewed || retention(c, now) < 0.85)
    .map(c => ({ c, p: priority(c, examDate, now) }))
    .sort((a, b) => b.p - a.p)
    .slice(0, slots)
    .map(x => x.c)
}

/**
 * Projection : si l'élève suit le plan chaque jour jusqu'à l'examen,
 * quelle part du programme sera solide (≥ 80 % retenu) le jour J ?
 * On suppose une révision « moyenne » à chaque fois : c'est une estimation prudente.
 */
export function projection(chapters: Chapter[], minutesPerDay: number, examDate: string | null, now = Date.now()) {
  const left = daysUntil(examDate, now)
  if (!chapters.length || left == null || left < 1) return null
  const sim = chapters.map(c => ({ ...c }))
  const horizon = Math.min(left, 365)
  let budget = 0 // minutes reportées d'un jour sur l'autre : 35 min/jour = un chapitre de plus tous les 2-3 jours
  for (let d = 0; d < horizon; d++) {
    const t = now + d * DAY
    budget += minutesPerDay
    const n = Math.floor(budget / BLOCK)
    if (n < 1) continue
    budget -= n * BLOCK
    for (const c of planToday(sim, n * BLOCK, examDate, t)) {
      c.stability = nextStability(c, "moyen", t)
      c.last_reviewed = new Date(t).toISOString()
      c.reviews++
    }
  }
  const exam = now + left * DAY
  const ready = sim.filter(c => retention(c, exam) >= 0.8).length
  const today = chapters.filter(c => retention(c, now) >= 0.7).length
  return { daysLeft: left, readyPct: Math.round((ready / chapters.length) * 100), todayPct: Math.round((today / chapters.length) * 100) }
}

// ── Programmes types (Terminale, bac général) ─────────────────────────────────
// Points de départ : l'élève coche ce qu'il a, retire, ajoute ses propres chapitres.
export const PROGRAMMES: { subject: string; chapters: string[] }[] = [
  { subject: "Philosophie", chapters: ["L'art", "Le bonheur", "La conscience", "Le devoir", "L'État", "L'inconscient", "La justice", "Le langage", "La liberté", "La nature", "La raison", "La religion", "La science", "La technique", "Le temps", "Le travail", "La vérité"] },
  { subject: "Maths", chapters: ["Suites", "Limites de fonctions", "Continuité", "Dérivation et convexité", "Fonction logarithme", "Fonctions trigonométriques", "Primitives et équations différentielles", "Calcul intégral", "Dénombrement", "Vecteurs, droites et plans de l'espace", "Orthogonalité et distances dans l'espace", "Loi binomiale", "Sommes de variables aléatoires", "Loi des grands nombres"] },
  { subject: "Physique-chimie", chapters: ["Transformations acide-base", "Méthodes physiques d'analyse", "Cinétique chimique", "Évolution spontanée d'un système", "Deuxième loi de Newton", "Mouvement dans un champ uniforme", "Mouvement des planètes et satellites", "Mécanique des fluides", "Thermodynamique", "Ondes : diffraction et interférences", "Lunette astronomique", "Effet photoélectrique", "Circuit RC", "Décroissance radioactive"] },
  { subject: "SVT", chapters: ["Brassage génétique", "Mutations et évolution", "Évolution et biodiversité", "Datation et histoire de la Terre", "Traces d'une ancienne chaîne de montagnes", "Climats passés et futurs", "Plantes et production", "Réflexe et système nerveux", "Glycémie et diabète", "Stress et adaptation"] },
  { subject: "SES", chapters: ["Croissance économique", "Commerce international", "Chômage", "Crises financières", "Politiques européennes", "Structure sociale", "École et société", "Mobilité sociale", "Mutations du travail", "Engagement politique", "Justice sociale", "Action publique pour l'environnement"] },
  { subject: "HGGSP", chapters: ["Les océans", "Le patrimoine", "L'environnement", "La connaissance", "Faire la guerre, faire la paix", "Histoire et mémoires"] },
  { subject: "Grand oral", chapters: ["Question 1", "Question 2"] },
]
