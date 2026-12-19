import type { Metadata } from "next"
import { Caveat } from "next/font/google"
import { Landing } from "@/components/landing"

export const metadata: Metadata = { alternates: { canonical: "/" } }

// Bricolage Grotesque et Geist viennent de la mise en page racine (communes à l'appli) ;
// l'écriture « stylo rouge » n'existe que sur l'accueil.
const hand = Caveat({ subsets: ["latin"], variable: "--font-land-hand", weight: ["600", "700"] })

export default function Home() {
  return <Landing fontClass={hand.variable} />
}
