import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Crée ton compte StudySeal en une minute : minuteur pomodoro, planning d'examens et un jardin qui pousse à chaque session.",
  alternates: { canonical: "/signup" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
