"use client"

// Visuel du haut de la page d'accueil : un jardin déjà bien construit, dessiné en direct
// (net sur téléphone, suit le thème jour/soir, jamais périmé comme une capture).

import { TownMap } from "@/components/town-map"
import { useTheme } from "@/lib/theme"
import type { TownGround, TownObject } from "@/lib/town"

const GROUND: TownGround[] = [
  ...[2, 3, 4, 5, 6, 7, 8, 9].map(y => ({ x: 5, y, kind: "chemin" })),
  { x: 7, y: 2, kind: "eau" }, { x: 8, y: 2, kind: "koi" }, { x: 7, y: 3, kind: "eau" }, { x: 8, y: 3, kind: "eau" },
  { x: 9, y: 2, kind: "eau" }, { x: 9, y: 3, kind: "koi" },
  { x: 1, y: 7, kind: "sable" }, { x: 2, y: 7, kind: "sable" }, { x: 1, y: 8, kind: "sable" }, { x: 2, y: 8, kind: "sable" },
  { x: 3, y: 8, kind: "fleurs" }, { x: 0, y: 4, kind: "fleurs" }, { x: 4, y: 2, kind: "fleurs" },
  { x: 8, y: 5, kind: "mousse" }, { x: 7, y: 5, kind: "mousse" },
]

const OBJECTS: TownObject[] = ([
  ["cerisier", 3, 3], ["lanterne", 4, 5], ["bambou", 0, 6], ["rocher", 2, 8, true], ["erable", 7, 5], ["torii", 5, 1],
  ["banc", 6, 6], ["lampions", 6, 3], ["jizo", 4, 8], ["cerisier", 0, 3, true], ["maison", 9, 6], ["pin", 3, 6],
  ["pavillon", 6, 8], ["echoppe", 9, 8], ["pagode", 1, 1], ["lanterne", 6, 1],
] as [string, number, number, boolean?][]).map(([item, x, y, flip], i) => ({ id: `h${i}`, item, x, y, flip: !!flip }))

export function HeroGarden() {
  const { theme } = useTheme()
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-[0_30px_80px_rgba(60,20,50,0.35)]">
      <TownMap objects={OBJECTS} ground={GROUND} night={theme === "night"}
        className="block h-auto w-full" />
    </div>
  )
}
