import type { Metadata, Viewport } from "next"
import { Geist_Mono, Bricolage_Grotesque, Geist } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { themeInitScript } from "@/lib/theme"
import { MotionProvider } from "@/components/motion-provider"
import "./globals.css"

// Titres : Bricolage Grotesque (franche, expressive) · Texte : Geist (net et très lisible)
const title = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-title",
  weight: ["500", "600", "700", "800"],
})

const body = Geist({
  subsets: ["latin"],
  variable: "--font-body",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://focusflow-omega-roan.vercel.app"
const description =
  "StudySeal calcule chaque jour les chapitres que tu es en train d'oublier et te dit quoi revoir. Le planning de révision pour le bac et les partiels, sans IA. 7 jours gratuits."

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "StudySeal — Revois ce que tu oublies",
    template: "%s · StudySeal",
  },
  description,
  applicationName: "StudySeal",
  appleWebApp: { capable: true, title: "StudySeal", statusBarStyle: "default" },
  keywords: ["application révision", "pomodoro", "planning de révision", "examens", "bac", "partiels", "étudiant", "lycéen", "concentration", "jardin zen"],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: "StudySeal",
    title: "StudySeal — Revois ce que tu oublies",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "StudySeal — Revois ce que tu oublies",
    description,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0d" },
  ],
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" className="dark bg-background" data-theme="night" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${title.variable} ${body.variable} ${geistMono.variable} font-sans antialiased min-h-screen`}
      >
        <MotionProvider>{children}</MotionProvider>
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
