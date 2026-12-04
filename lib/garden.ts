// Jardin zen : chaque minute de focus fait pousser le jardin.
// Une session où l'élève a quitté l'onglet compte moitié.

export type GardenData = {
  name: string
  is_me: boolean
  points: number      // minutes de focus « utiles »
  minutes: number
  sessions: number
  distracted: number
  active7: number     // jours avec au moins une session sur les 7 derniers
  since: string | null
}

export type GardenItemId =
  | "pierre" | "mousse" | "bambous" | "lanterne" | "etang" | "koi" | "pont"
  | "cerisier" | "azalees" | "grand-cerisier" | "torii" | "pavillon" | "lampions" | "cascade"

export const GARDEN_ITEMS: { id: GardenItemId; name: string; at: number; text: string }[] = [
  { id: "pierre", name: "La première pierre", at: 15, text: "Tout jardin commence par une pierre posée dans le sable." },
  { id: "mousse", name: "La mousse", at: 45, text: "Elle pousse lentement, comme les bonnes habitudes." },
  { id: "bambous", name: "Les bambous", at: 90, text: "Ils plient sous le vent mais ne cassent pas." },
  { id: "lanterne", name: "La lanterne de pierre", at: 150, text: "Elle éclaire le jardin quand la nuit tombe." },
  { id: "etang", name: "L'étang", at: 240, text: "Une eau calme, pour un esprit calme." },
  { id: "koi", name: "Les carpes koï", at: 360, text: "Elles remontent le courant : un symbole de persévérance." },
  { id: "pont", name: "Le pont rouge", at: 500, text: "Pour passer d'une rive à l'autre, d'un chapitre au suivant." },
  { id: "cerisier", name: "Le jeune cerisier", at: 700, text: "Il fleurit quand tu reviens souvent travailler." },
  { id: "azalees", name: "Les azalées", at: 950, text: "Des taches de couleur au pied des pierres." },
  { id: "grand-cerisier", name: "Le grand cerisier", at: 1250, text: "Des dizaines d'heures de travail, en fleurs." },
  { id: "torii", name: "Le torii", at: 1600, text: "Le portail qui marque l'entrée d'un lieu précieux." },
  { id: "pavillon", name: "Le pavillon de thé", at: 2000, text: "Un abri pour souffler entre deux révisions." },
  { id: "lampions", name: "Les lampions", at: 2500, text: "Le jardin s'illumine pour fêter ton travail." },
  { id: "cascade", name: "La cascade", at: 3200, text: "Plus de 50 heures de focus : l'eau ne s'arrête plus." },
]

export function unlocked(points: number) {
  return new Set(GARDEN_ITEMS.filter(i => points >= i.at).map(i => i.id))
}

export function nextItem(points: number) {
  return GARDEN_ITEMS.find(i => points < i.at) ?? null
}

/** Floraison du cerisier selon la régularité des 7 derniers jours (0 → branches nues, 1 → pleine floraison) */
export function bloom(active7: number) {
  return Math.min(1, active7 / 5)
}

export function fmtMinutes(min: number) {
  const h = Math.floor(min / 60), m = min % 60
  if (h === 0) return `${m} min`
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`
}
