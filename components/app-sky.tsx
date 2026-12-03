"use client"

import { usePathname } from "next/navigation"
import { SkyBackdrop } from "@/components/sky-backdrop"

// Ciel complet sur la page Focus, ciel calme sur les pages où l'on lit et écrit
export function AppSky() {
  const pathname = usePathname()
  const full = pathname.startsWith("/focus") || pathname.startsWith("/salle/")
  return <SkyBackdrop soft={!full} className="fixed inset-0 lg:left-64" />
}
