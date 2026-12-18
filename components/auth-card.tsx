"use client"

// Carte des petites pages de compte (mot de passe oublié, nouveau mot de passe, lien expiré)

import Link from "next/link"
import type { ReactNode } from "react"
import { AuthShell, authInput as shellInput, authButton as shellButton } from "@/components/auth-shell"

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <AuthShell title={title} subtitle={subtitle}
      footer={<Link href="/login" className="font-bold text-brand underline-offset-4 hover:underline">← Retour à la connexion</Link>}>
      {children}
    </AuthShell>
  )
}

export const authInput = shellInput
export const authButton = shellButton
export const authButtonStyle = {}
