"use client"

// Les morceaux de « Contrôle demain » réutilisés sur Aujourd'hui et sur la page Contrôles.

import Link from "next/link"
import { ArrowRight, CalendarCheck, Check, Sparkles } from "lucide-react"
import type { Chapter } from "@/lib/memoire"
import { cn, fr } from "@/lib/utils"
import { aVenir, chapitreDe, etatEtape, lienEtape, planControle, quand, today, type Controle, type Etape, type EtatEtape } from "@/lib/controles"

const PASTILLE: Record<EtatEtape, string> = {
  fait: "bg-brand text-on-brand border-transparent",
  aujourdhui: "border-[var(--seal)] bg-[var(--cta-soft)] text-ink",
  "a-venir": "border-line-strong bg-surface text-ink-2",
  passe: "border-dashed border-line-strong bg-transparent text-ink-2",
}

export function titreControle(c: Controle, ref = today()) {
  const q = quand(c.date, ref)
  return q === "aujourd'hui" ? "Contrôle aujourd'hui" : q === "demain" ? "Contrôle demain" : `Contrôle ${q}`
}

/** Les étapes jusqu'au jour J, en frise verticale */
export function EtapesFrise({ c, ch }: { c: Controle; ch: Chapter | null }) {
  const ref = today()
  const etapes = planControle(c, ref)
  return (
    <ol className="relative space-y-3 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-px before:bg-line-strong">
      {etapes.map((e, k) => {
        const st = etatEtape(e, ch, ref)
        const l = lienEtape(e, c, ch)
        return (
          <li key={e.day} className="relative flex gap-3">
            <span className={cn("relative z-[1] flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 text-[13px] font-bold", PASTILLE[st])}>
              {st === "fait" ? <Check className="h-4 w-4" aria-hidden /> : k + 1}
            </span>
            <div className={cn("min-w-0 flex-1 pb-1", st === "passe" && "opacity-70")}>
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-ink-2">
                {e.offset === 0 && st !== "fait" ? "Ce soir" : cap(quand(e.day, ref))}
                <span className="sr-only"> · {st === "fait" ? "fait" : st === "aujourdhui" ? "à faire aujourd'hui" : st === "passe" ? "passé" : "à venir"}</span>
              </p>
              <p className="font-semibold text-ink">{e.titre}</p>
              <p className="text-sm text-ink-2">{e.detail}</p>
              {st === "aujourdhui" && (
                <Link href={l.href} className="ss-btn ss-btn-ink mt-2 !min-h-11 text-sm">{l.cta} <ArrowRight className="ss-arrow h-3.5 w-3.5" /></Link>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Sur Aujourd'hui : le contrôle le plus proche et l'étape du jour, ou l'invitation à en ajouter un */
export function ControleCarte({ controles, chapters }: { controles: Controle[] | undefined; chapters: Chapter[] }) {
  const ref = today()
  const list = aVenir(controles, ref)
  const c = list[0]
  if (!c) return (
    <div className="ss-card flex h-full flex-col p-5 sm:p-6">
      <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-seal"><CalendarCheck className="h-4 w-4" aria-hidden />Un contrôle bientôt&#8239;?</p>
      <p className="mt-2 font-display text-xl font-bold tracking-[-0.02em] text-ink">Dis-le, on prépare le jour J.</p>
      <p className="mt-1.5 flex-1 text-sm text-ink-2">Le chapitre et la date suffisent : la fiche ce soir, des rappels espacés, 5 minutes le matin même.</p>
      <Link href="/controle" className="ss-btn ss-btn-ghost mt-4 self-start !min-h-11 text-sm">Ajouter un contrôle <ArrowRight className="ss-arrow h-3.5 w-3.5" /></Link>
    </div>
  )
  const ch = chapitreDe(c, chapters)
  const etapes = planControle(c, ref)
  const dujour = etapes.find(e => e.day === ref) ?? null
  const fait = dujour ? etatEtape(dujour, ch, ref) === "fait" : false
  const suivante = etapes.find(e => e.day > ref)
  const l = dujour ? lienEtape(dujour, c, ch) : null
  return (
    <div className="flex h-full flex-col rounded-[1.5rem] bg-[linear-gradient(135deg,#ffb02e,#e0380d)] p-[1.5px] shadow-[var(--shadow)]">
      <div className="flex h-full flex-col rounded-[calc(1.5rem-1.5px)] bg-surface p-5 sm:p-6">
        <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-seal"><CalendarCheck className="h-4 w-4" aria-hidden />{titreControle(c, ref)}</p>
        <p className="mt-2 line-clamp-2 font-display text-xl font-bold tracking-[-0.02em] text-ink">{fr(c.name)}</p>
        <p className="text-sm text-ink-2">{c.subject}{list.length > 1 ? ` · et ${list.length - 1} autre${list.length > 2 ? "s" : ""}` : ""}</p>
        <div className="mt-3 flex-1 rounded-2xl bg-[var(--paper)] p-3.5">
          {dujour && !fait ? (
            <>
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-ink-2">{dujour.offset === 0 && dujour.kind !== "rappel" ? "Ce soir" : "Aujourd'hui"}</p>
              <p className="font-semibold text-ink">{dujour.titre}</p>
              <p className="text-sm text-ink-2">{dujour.detail}</p>
            </>
          ) : (
            <p className="flex items-start gap-2 text-sm text-ink"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-seal" aria-hidden />
              <span>{fait ? "Étape du jour faite." : "Rien à faire aujourd'hui."}{suivante ? ` Prochaine étape ${quand(suivante.day, ref)}\u202F: ${suivante.titre.charAt(0).toLowerCase()}${suivante.titre.slice(1)}.` : ""}</span>
            </p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {dujour && !fait && l && <Link href={l.href} className="kz-cta inline-flex min-h-11 items-center gap-2 px-5 text-sm font-semibold">{l.cta} <ArrowRight className="h-3.5 w-3.5" /></Link>}
          <Link href="/controle" className="ss-btn ss-btn-ghost !min-h-11 text-sm">Voir le plan</Link>
        </div>
      </div>
    </div>
  )
}

/** Sur Aujourd'hui : l'entrée de l'interro du soir */
export function InterroCarte({ fragiles }: { fragiles: number }) {
  return (
    <div className="ss-card flex h-full flex-col p-5 sm:p-6">
      <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-seal"><Sparkles className="h-4 w-4" aria-hidden />Interro du soir</p>
      <p className="mt-2 font-display text-xl font-bold tracking-[-0.02em] text-ink">5 questions, 5 minutes.</p>
      <p className="mt-1.5 flex-1 text-sm text-ink-2">
        Mélangées, tirées des chapitres qui s&apos;effacent{fragiles > 0 ? <> ({fragiles} en ce moment)</> : null}. Tu dis si tu savais, ton programme suit.
      </p>
      <Link href="/interro" className="ss-btn ss-btn-ink mt-4 self-start !min-h-11 text-sm">Commencer l&apos;interro <ArrowRight className="ss-arrow h-3.5 w-3.5" /></Link>
    </div>
  )
}

export type { Etape }
