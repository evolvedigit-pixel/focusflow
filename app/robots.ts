import type { MetadataRoute } from "next"

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://focusflow-omega-roan.vercel.app"

// Les pages de l'app (connectée) n'ont rien à faire dans Google : seules les pages publiques sont indexées.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dashboard", "/daily", "/focus", "/tasks", "/planner", "/habits", "/goals", "/journal",
        "/analytics", "/leaderboard", "/profile", "/settings", "/jardin", "/salle", "/share",
        "/bienvenue", "/rejoindre", "/auth", "/api", "/nouveau-mot-de-passe", "/programme", "/payer",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
