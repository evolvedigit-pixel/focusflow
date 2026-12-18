import type { MetadataRoute } from "next"

// Permet d'installer StudySeal sur l'écran d'accueil du téléphone, comme une appli
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StudySeal — Révise mieux, pas plus",
    short_name: "StudySeal",
    description: "Focus, jardin japonais, planning et progression pour les étudiants.",
    lang: "fr",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#1c1611",
    theme_color: "#1c1611",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Lancer une session", url: "/focus" },
      { name: "Mon jardin", url: "/jardin" },
    ],
  }
}
