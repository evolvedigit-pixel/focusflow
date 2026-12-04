"use client"

// Carte des petites pages de compte (mot de passe oublié, nouveau mot de passe, lien expiré)

import Link from "next/link"
import { motion } from "framer-motion"
import type { ReactNode } from "react"
import { SkyBackdrop } from "@/components/sky-backdrop"
import { LogoMark } from "@/components/logo"

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4">
      <SkyBackdrop soft />
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="relative z-10 w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="mb-7 inline-flex items-center gap-2.5">
            <LogoMark size={42} />
            <span className="text-2xl font-black text-white" style={{ fontFamily: "var(--font-display)", letterSpacing: "-0.4px" }}>Kanzen</span>
          </Link>
          <h1 className="mb-2 text-3xl font-black text-white" style={{ fontFamily: "var(--font-display)", letterSpacing: "-0.5px" }}>{title}</h1>
          {subtitle && <p className="text-sm text-white/65">{subtitle}</p>}
        </div>
        <div className="relative overflow-hidden rounded-2xl p-8"
          style={{ background: "color-mix(in srgb, var(--color-white) 3%, transparent)", border: "1px solid color-mix(in srgb, var(--color-white) 8%, transparent)", backdropFilter: "blur(20px)", boxShadow: "0 24px 80px rgba(0,0,0,0.4)" }}>
          {children}
        </div>
        <div className="mt-6 text-center">
          <Link href="/login" className="text-xs text-white/55 transition-colors hover:text-white/65">← Retour à la connexion</Link>
        </div>
      </motion.div>
    </div>
  )
}

export const authInput = "pl-10 h-12 bg-white/[0.04] border-white/[0.08] focus:border-violet-500/50 rounded-xl text-white placeholder:text-white/55"
export const authButton = "w-full h-12 rounded-xl text-sm font-bold text-on-brand flex items-center justify-center gap-2 transition-all disabled:opacity-50"
export const authButtonStyle = { background: "var(--brand)", boxShadow: "0 8px 24px color-mix(in srgb, var(--brand) 35%, transparent)" }
