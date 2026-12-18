import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connecte-toi à StudySeal pour reprendre tes révisions, ton planning et ton jardin.",
  alternates: { canonical: "/login" },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
