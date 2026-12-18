"use client"

// Écrans de compte Kanzen v2 : le formulaire sur le papier à gauche,
// le jardin sur un panneau vert à droite (ordinateur seulement).

import Link from "next/link"
import type { ReactNode } from "react"
import { Logo } from "@/components/logo"
import { HeroGarden } from "@/components/hero-garden"

export const authInput = "h-12 rounded-xl border-line-strong bg-surface pl-10 text-base text-ink placeholder:text-ink-2/70 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/25"
export const authLabel = "text-sm font-bold text-ink"
export const authButton = "kz-btn flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-bold text-on-brand hover:bg-brand-hover disabled:opacity-60"
export const authLink = "font-bold text-brand underline-offset-4 hover:underline"

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1fr]">
      <main className="flex flex-col px-4 py-6 sm:px-8">
        <Link href="/" aria-label="Kanzen, accueil" className="kz-btn self-start"><Logo size={30} /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10" data-enter>
          <div>
            <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] text-ink">{title}</h1>
            {subtitle && <p className="mt-2 text-ink-2">{subtitle}</p>}
          </div>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-8 text-sm text-ink-2">{footer}</div>}
        </div>
      </main>
      <aside aria-hidden className="relative hidden overflow-hidden bg-brand lg:flex lg:flex-col lg:justify-between lg:p-12">
        <p className="max-w-sm font-display text-3xl font-bold leading-tight text-on-brand">
          Une session terminée, un objet de plus dans ton jardin.
        </p>
        <div className="mx-auto w-full max-w-xl rounded-2xl bg-[var(--paper)] p-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)]">
          <HeroGarden className="block h-auto w-full" />
        </div>
      </aside>
    </div>
  )
}
