import type { MetadataRoute } from "next"

// Permet d'installer Kanzen sur l'écran d'accueil du téléphone, comme une appli
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kanzen — Révise mieux, pas plus",
    short_name: "Kanzen",
    description: "Focus, fiches de révision, planning et progression pour les étudiants.",
    lang: "fr",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#150f1d",
    theme_color: "#150f1d",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Lancer une session", url: "/focus" },
      { name: "Réviser mes fiches", url: "/reviser/session" },
    ],
  }
}
