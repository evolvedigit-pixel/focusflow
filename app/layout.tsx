import type { Metadata, Viewport } from "next"
import { Geist_Mono, Bricolage_Grotesque, Figtree } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { themeInitScript } from "@/lib/theme"
import { MotionProvider } from "@/components/motion-provider"
import "./globals.css"

// Titres : Bricolage Grotesque · Texte : Figtree
const title = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-title",
  weight: ["500", "600", "700", "800"],
})

const body = Figtree({
  subsets: ["latin"],
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://focusflow-omega-roan.vercel.app"
const description =
  "Kanzen, l'app de révision des étudiants : un minuteur de focus, un planning d'examens et un jardin qui pousse à chaque session terminée. Sur ordinateur et téléphone."

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kanzen — L'app de révision qui fait pousser un jardin",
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
    title: "Kanzen — L'app de révision qui fait pousser un jardin",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Kanzen — L'app de révision qui fait pousser un jardin",
    description,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f0e7" },
    { media: "(prefers-color-scheme: dark)", color: "#121512" },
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
