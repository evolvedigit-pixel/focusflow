// Mon jardin : chaque session de focus rapporte des pièces,
// et l'élève achète des éléments japonais qu'il place où il veut sur sa carte.
// Les prix et les tailles sont aussi en base (table town_catalog) : c'est la base qui décide.

export const SIZE = 10          // carte de 10 × 10 cases
export const WELCOME = 50       // pièces offertes au départ

export type Cat = "sol" | "nature" | "zen" | "ville"
export type CatalogItem = { id: string; name: string; cat: Cat; price: number; w: number; d: number; text: string }

export const CATS: { id: Cat; label: string }[] = [
  { id: "sol", label: "Sols" }, { id: "nature", label: "Nature" }, { id: "zen", label: "Zen" }, { id: "ville", label: "Village" },
]

export const CATALOG: CatalogItem[] = [
  // Sols (une case, se peignent)
  { id: "herbe", name: "Herbe", cat: "sol", price: 2, w: 1, d: 1, text: "Une herbe bien tendre." },
  { id: "fleurs", name: "Prairie fleurie", cat: "sol", price: 5, w: 1, d: 1, text: "De petites fleurs sauvages." },
  { id: "mousse", name: "Mousse", cat: "sol", price: 4, w: 1, d: 1, text: "Elle pousse lentement, comme les bonnes habitudes." },
  { id: "sable", name: "Sable ratissé", cat: "sol", price: 6, w: 1, d: 1, text: "Les lignes du jardin sec." },
  { id: "chemin", name: "Pas japonais", cat: "sol", price: 6, w: 1, d: 1, text: "Des pierres plates pour traverser." },
  { id: "paves", name: "Pavés", cat: "sol", price: 8, w: 1, d: 1, text: "Les ruelles du village." },
  { id: "eau", name: "Eau", cat: "sol", price: 10, w: 1, d: 1, text: "Une eau calme, pour un esprit calme." },
  { id: "koi", name: "Bassin à carpes", cat: "sol", price: 25, w: 1, d: 1, text: "Les carpes koï, symbole de persévérance." },
  // Nature
  { id: "rocher", name: "Rocher", cat: "nature", price: 15, w: 1, d: 1, text: "Tout jardin commence par une pierre." },
  { id: "azalee", name: "Azalées", cat: "nature", price: 20, w: 1, d: 1, text: "Des touches de couleur." },
  { id: "bambou", name: "Bambous", cat: "nature", price: 30, w: 1, d: 1, text: "Ils plient sous le vent mais ne cassent pas." },
  { id: "bonsai", name: "Bonsaï", cat: "nature", price: 40, w: 1, d: 1, text: "Des années de patience." },
  { id: "pin", name: "Pin noir", cat: "nature", price: 50, w: 1, d: 1, text: "Toujours vert, même en hiver." },
  { id: "erable", name: "Érable rouge", cat: "nature", price: 70, w: 1, d: 1, text: "Le rouge de l'automne à Kyoto." },
  { id: "cerisier", name: "Cerisier", cat: "nature", price: 90, w: 1, d: 1, text: "Le sakura, en pleine floraison." },
  { id: "grand-cerisier", name: "Grand cerisier", cat: "nature", price: 260, w: 2, d: 2, text: "Un arbre centenaire couvert de fleurs." },
  // Zen
  { id: "banc", name: "Banc", cat: "zen", price: 25, w: 1, d: 1, text: "Pour souffler entre deux chapitres." },
  { id: "tsukubai", name: "Bassin de pierre", cat: "zen", price: 35, w: 1, d: 1, text: "Le tsukubai, où l'on se purifie." },
  { id: "lanterne", name: "Lanterne de pierre", cat: "zen", price: 45, w: 1, d: 1, text: "Elle éclaire le jardin la nuit." },
  { id: "jizo", name: "Statue Jizō", cat: "zen", price: 55, w: 1, d: 1, text: "Le protecteur des voyageurs." },
  { id: "lampions", name: "Lampions", cat: "zen", price: 65, w: 1, d: 1, text: "Pour fêter ton travail." },
  { id: "pont", name: "Pont rouge", cat: "zen", price: 120, w: 1, d: 1, text: "Pour passer d'une rive à l'autre." },
  { id: "torii", name: "Torii", cat: "zen", price: 220, w: 1, d: 1, text: "Le portail d'un lieu précieux." },
  { id: "pavillon", name: "Pavillon de thé", cat: "zen", price: 480, w: 2, d: 2, text: "Un abri pour la cérémonie du thé." },
  // Village
  { id: "puits", name: "Puits", cat: "ville", price: 70, w: 1, d: 1, text: "Le cœur du village." },
  { id: "maison", name: "Maison machiya", cat: "ville", price: 180, w: 1, d: 1, text: "Une maison de ville en bois." },
  { id: "echoppe", name: "Échoppe de ramen", cat: "ville", price: 240, w: 1, d: 1, text: "Un bol chaud après les révisions." },
  { id: "onsen", name: "Onsen", cat: "ville", price: 600, w: 2, d: 2, text: "Un bain chaud en plein air." },
  { id: "temple", name: "Temple", cat: "ville", price: 900, w: 2, d: 2, text: "Le silence des grandes salles." },
  { id: "pagode", name: "Pagode", cat: "ville", price: 1400, w: 2, d: 2, text: "Cinq toits vers le ciel." },
  { id: "chateau", name: "Château", cat: "ville", price: 2500, w: 2, d: 2, text: "Le donjon blanc des seigneurs." },
]

export const ITEM = Object.fromEntries(CATALOG.map(i => [i.id, i])) as Record<string, CatalogItem>

/** Pièces gagnées pour une session : plus elle est longue, plus le bonus est grand. Moitié si l'élève a quitté StudySeal. */
export function coinsFor(minutes: number, distracted = false) {
  const mult = minutes >= 90 ? 2 : minutes >= 50 ? 1.5 : minutes >= 25 ? 1.2 : 1
  return Math.round(minutes * mult * (distracted ? 0.5 : 1))
}

export const REWARD_TABLE = [10, 25, 50, 90].map(m => ({ minutes: m, coins: coinsFor(m) }))

export type TownObject = { id: string; item: string; x: number | null; y: number | null; flip: boolean }
export type TownGround = { x: number; y: number; kind: string }
export type TownData = {
  name: string; is_me: boolean; balance: number | null; earned: number
  minutes: number; sessions: number; objects: TownObject[]; ground: TownGround[]
}
