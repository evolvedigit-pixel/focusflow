import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono, Sora } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import "./globals.css"

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
})

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  weight: ["400", "600", "700", "800"],
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://focusflow-omega-roan.vercel.app"
const description =
  "FocusFlow transforme tes révisions en jeu de progression : timer Pomodoro, XP, séries de jours, habitudes, planning et classement. Gratuit, pensé pour les étudiants."

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "FocusFlow — Concentration et discipline pour étudiants",
    template: "%s · FocusFlow",
  },
  description,
  applicationName: "FocusFlow",
  keywords: ["pomodoro", "révisions", "étudiant", "concentration", "productivité", "habitudes", "planning"],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: "FocusFlow",
    title: "FocusFlow — Maîtrise ta concentration",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "FocusFlow — Maîtrise ta concentration",
    description,
  },
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
}

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="fr" className="dark bg-background">
      <body
        className={`${geist.variable} ${geistMono.variable} ${sora.variable} font-sans antialiased min-h-screen`}
      >
        {children}
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  )
}
