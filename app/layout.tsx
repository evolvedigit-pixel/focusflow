import type { Metadata, Viewport } from "next"
import { Geist_Mono, Fredoka, Nunito } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { themeInitScript } from "@/lib/theme"
import { MotionProvider } from "@/components/motion-provider"
import "./globals.css"

// Titres : Fredoka (ronde, chaleureuse) · Texte : Nunito (douce et très lisible)
const title = Fredoka({
  subsets: ["latin"],
  variable: "--font-title",
  weight: ["500", "600", "700"],
})

const body = Nunito({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700", "800"],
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
    { media: "(prefers-color-scheme: light)", color: "#fff8ee" },
    { media: "(prefers-color-scheme: dark)", color: "#1c1611" },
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
