import type { MetadataRoute } from "next"

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://focusflow-omega-roan.vercel.app"

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [string, number][] = [
    ["/", 1], ["/signup", 0.8], ["/login", 0.5],
    ["/conditions", 0.2], ["/confidentialite", 0.2], ["/mentions-legales", 0.2],
  ]
  return pages.map(([path, priority]) => ({ url: `${siteUrl}${path}`, changeFrequency: "monthly", priority }))
}
