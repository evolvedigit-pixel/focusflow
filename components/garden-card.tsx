"use client"

import Link from "next/link"
import { ArrowRight, Coins } from "lucide-react"
import { CATALOG, coinsFor } from "@/lib/town"
import { ItemPreview } from "@/components/town-map"

// Carte « Mon jardin » de la page Aujourd'hui : le solde, ce qu'on peut acheter
// et ce qu'il manque pour l'objet suivant, en minutes de focus.
const ITEMS = CATALOG.filter(i => i.cat !== "sol").sort((a, b) => a.price - b.price)

export function GardenCard({ coins }: { coins: number }) {
  const next = ITEMS.find(i => i.price > coins)
  const affordable = [...ITEMS].reverse().find(i => i.price <= coins)
  const missing = next ? next.price - coins : 0
  // minutes de focus nécessaires, en sessions de 50 min (bonus ×1,5)
  const minutes = next ? Math.max(10, Math.ceil(missing / 1.5 / 5) * 5) : 0
  const show = affordable ?? next

  return (
    <Link href="/jardin" className="kz-lift group block rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-ink-2">Mon jardin</p>
          <p className="mt-1 flex items-center gap-1.5 font-display text-3xl font-extrabold tabular-nums text-ink">
            {coins.toLocaleString("fr-FR")} <Coins className="h-5 w-5 text-gold" aria-hidden /><span className="sr-only">pièces</span>
          </p>
        </div>
        {show && <ItemPreview item={show.id} className="h-16 w-16 flex-shrink-0" />}
      </div>
      <div className="mt-4 space-y-1.5 text-sm">
        {affordable && <p className="text-ink"><b>{affordable.name}</b> est à ta portée ({affordable.price} pièces).</p>}
        {next && (
          <p className="text-ink-2">
            Prochain : <b className="text-ink">{next.name}</b>, encore {missing} pièces, soit environ {minutes} min de focus.
          </p>
        )}
        {!next && <p className="text-ink-2">Tu peux tout acheter. Il reste à trouver la place.</p>}
      </div>
      <span className="kz-link mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand">
        Ouvrir mon jardin <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
      <span className="sr-only">Une session de 50 minutes rapporte {coinsFor(50)} pièces.</span>
    </Link>
  )
}
