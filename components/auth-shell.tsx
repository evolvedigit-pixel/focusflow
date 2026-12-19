"use client"

// Écrans de compte StudySeal : le formulaire sur le papier à gauche,
// à droite (ordinateur seulement) la même démo que l'accueil, calculée par le vrai moteur.

import Link from "next/link"
import type { ReactNode } from "react"
import { Logo } from "@/components/logo"
import { HeroDemo } from "@/components/landing-motion"

export const authInput = "h-12 rounded-xl border-line-strong bg-surface pl-10 text-base text-ink placeholder:text-ink-2/70 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/25"
export const authLabel = "text-sm font-bold text-ink"
export const authButton = "kz-cta flex h-13 min-h-12 w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold disabled:opacity-60"
export const authLink = "font-bold text-brand underline-offset-4 hover:underline"

export function AuthShell({ title, subtitle, children, footer, asideTitle = "Ce soir, tu sauras quoi réviser." }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; asideTitle?: string }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1fr]">
      <main className="flex flex-col px-4 py-6 sm:px-8">
        <Link href="/" aria-label="StudySeal, accueil" className="kz-btn self-start"><Logo size={30} /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10" data-enter>
          <div>
            <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-ink">{title}</h1>
            {subtitle && <p className="mt-2 text-ink-2">{subtitle}</p>}
          </div>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-sm text-ink-2">{footer}</div>}
        </div>
      </main>
      <aside aria-hidden inert className="kz-land relative hidden lg:block">
        <div className="land-red flex h-full flex-col justify-center gap-10 overflow-hidden p-12">
          <div className="mx-auto w-full max-w-xl">
            <p className="ld text-[2.4rem] font-semibold leading-[1.05]">{asideTitle}</p>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[var(--cream-2)]">StudySeal suit chaque chapitre et te donne, chaque soir, ceux qui s&apos;effacent de ta mémoire.</p>
          </div>
          <HeroDemo compact />
        </div>
      </aside>
    </div>
  )
}
