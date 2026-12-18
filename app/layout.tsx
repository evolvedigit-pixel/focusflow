import type { Metadata, Viewport } from "next"
import { Geist_Mono, Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { themeInitScript } from "@/lib/theme"
import { MotionProvider } from "@/components/motion-provider"
import "./globals.css"

// Titres : Shippori Mincho (style estampe) · Texte : Zen Kaku Gothic New
const mincho = Shippori_Mincho({
  subsets: ["latin"],
  variable: "--font-mincho",
  weight: ["500", "700", "800"],
})

const zen = Zen_Kaku_Gothic_New({
  subsets: ["latin"],
  variable: "--font-zen",
  weight: ["400", "500", "700"],
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://focusflow-omega-roan.vercel.app"
const description =
  "Kanzen transforme tes révisions en jeu de progression : timer Pomodoro, un jardin japonais à construire avec tes sessions, XP, séries de jours, planning et classement. Gratuit, pensé pour les étudiants."

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kanzen — App de révision Pomodoro avec un jardin japonais",
    template: "%s · Kanzen",
  },
  description,
  applicationName: "Kanzen",
  alternates: { canonical: "/" },
  appleWebApp: { capable: true, title: "Kanzen", statusBarStyle: "default" },
  keywords: ["pomodoro", "révisions", "jardin zen", "motivation", "étudiant", "concentration", "productivité", "habitudes", "planning"],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: "Kanzen",
    title: "Kanzen — Révise mieux, pas plus",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Kanzen — Révise mieux, pas plus",
    description,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff6f0" },
    { media: "(prefers-color-scheme: dark)", color: "#150f1d" },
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
        className={`${mincho.variable} ${zen.variable} ${geistMono.variable} font-sans antialiased min-h-screen`}
      >
        <MotionProvider>{children}</MotionProvider>
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
