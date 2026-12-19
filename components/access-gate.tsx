"use client"

// Après l'essai, l'appli affiche l'écran de paiement à la place des pages de travail.
// Paramètres, profil et paiement restent ouverts : l'élève garde la main sur son compte.

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, Lock } from "lucide-react"
import { getAccess, type Access } from "@/lib/acces"

const OPEN = ["/payer", "/settings", "/profile"]

export function AccessGate({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const [a, setA] = useState<Access | null>(null)
  useEffect(() => { getAccess().then(setA).catch(() => {}) }, [path])

  const open = OPEN.some(p => path === p || path.startsWith(p + "/"))
  if (a && !a.hasAccess && !open) return <Paywall />

  return (
    <>
      {a && !a.paid && a.hasAccess && a.daysLeft <= 3 && !open && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border-2 border-line bg-surface py-2 pl-4 pr-2 sm:py-3 sm:pr-3">
          <p className="min-w-0 text-sm text-ink">
            <b>{a.daysLeft <= 1 ? "Dernier jour d'essai." : `Encore ${a.daysLeft} jours d'essai.`}</b>{" "}
            <span className="hidden text-ink-2 sm:inline">Ton programme reste à toi, quoi qu'il arrive.</span>
          </p>
          <Link href="/payer" className="kz-cta inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-extrabold">Débloquer pour 5 €</Link>
        </div>
      )}
      {children}
    </>
  )
}

function Paywall() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-soft text-gold"><Lock className="h-6 w-6" /></span>
      <h1 className="mt-5 font-display text-3xl font-bold text-ink sm:text-4xl">Tes 7 jours d'essai sont terminés</h1>
      <p className="mt-3 text-lg leading-relaxed text-ink-2">
        Ton programme, ta mémoire chapitre par chapitre et ton historique sont toujours là. Débloque StudySeal une fois pour retrouver ton plan du soir, jusqu'au bac et après.
      </p>
      <Link href="/payer" className="kz-cta mt-8 inline-flex min-h-14 items-center gap-2 rounded-2xl px-7 text-[17px] font-extrabold">
        Débloquer pour 5 €, une fois <ArrowRight className="h-5 w-5" />
      </Link>
      <p className="mt-4 text-sm text-ink-2">Pas d'abonnement. Paiement sécurisé par Stripe.</p>
    </div>
  )
}
