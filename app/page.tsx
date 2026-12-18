import type { Metadata } from "next"
import { Bricolage_Grotesque, Caveat, Geist } from "next/font/google"
import { Landing } from "@/components/landing"

export const metadata: Metadata = { alternates: { canonical: "/" } }

// Polices de la page d'accueil uniquement (l'appli garde les siennes)
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-land-display", weight: ["500", "600", "700"] })
const sans = Geist({ subsets: ["latin"], variable: "--font-land-sans" })
const hand = Caveat({ subsets: ["latin"], variable: "--font-land-hand", weight: ["600", "700"] })

export default function Home() {
  return <Landing fontClass={`${display.variable} ${sans.variable} ${hand.variable}`} />
}
