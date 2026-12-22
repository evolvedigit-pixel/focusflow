"use client"

// « Teste-toi » qui nourrit la mémoire : l'élève ouvre la réponse, dit s'il savait,
// et le chapitre est revu dans Mon programme (lib/rappel.ts). Aucune IA : c'est lui qui juge.

import { useEffect, useState } from "react"
import Link from "next/link"
import { Check, ChevronDown, Loader2, Plus, RotateCcw } from "lucide-react"
import { cn, fr } from "@/lib/utils"
import type { FicheMeta, QA } from "@/lib/fiches"
import { REPONSES, noterQuiz, dansJours, PAUSE_MIN, type Bilan, type Reponse } from "@/lib/rappel"

export const PROGRAMME_EVENT = "ss-programme"

export const Html = ({ html, className, as: Tag = "div" }: { html: string; className?: string; as?: "div" | "span" | "p" }) =>
  <Tag className={cn("fiche-html", className)} dangerouslySetInnerHTML={{ __html: html }} />

const TON: Record<Reponse, string> = {
  pas: "border-[var(--seal)] bg-[var(--cta-soft)] text-ink",
  hesitais: "border-[var(--gold)] bg-[var(--gold-soft)] text-ink",
  savais: "border-transparent bg-brand text-on-brand",
}

/** Les trois réponses possibles, en boutons à bascule */
export function RatingButtons({ value, onChange, disabled, label, big }: {
  value: Reponse | null; onChange: (r: Reponse) => void; disabled?: boolean; label: string; big?: boolean
}) {
  return (
    <div role="group" aria-label={label} className="no-print grid grid-cols-3 gap-2">
      {REPONSES.map(r => {
        const on = value === r.id
        return (
          <button key={r.id} type="button" disabled={disabled} aria-pressed={on} onClick={() => onChange(r.id)}
            className={cn("kz-btn flex items-center justify-center gap-1 rounded-xl border-2 px-1.5 text-center font-bold leading-tight disabled:cursor-default",
              big ? "min-h-14 text-[15px]" : "min-h-11 text-[13.5px] sm:text-sm",
              on ? TON[r.id] : "border-line bg-surface text-ink hover:border-ink", disabled && !on && "opacity-55")}>
            {on && <Check aria-hidden className="h-3.5 w-3.5 flex-shrink-0" />}<span className="sm:hidden">{r.court}<span className="sr-only">, {r.label.toLowerCase()}</span></span><span className="hidden sm:inline">{r.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Une pastille par question : de quoi lire le résultat d'un coup d'œil */
export function ScoreDots({ reponses }: { reponses: (Reponse | null)[] }) {
  return (
    <span aria-hidden className="flex gap-1">
      {reponses.map((r, i) => (
        <span key={i} className={cn("h-2.5 w-2.5 rounded-full",
          r === "savais" ? "bg-brand" : r === "hesitais" ? "bg-gold" : r === "pas" ? "bg-[var(--seal)]" : "border border-dashed border-line-strong")} />
      ))}
    </span>
  )
}

export function bilanTexte(b: Bilan, nom: string): string {
  if (b.etat === "note") return b.scelle
    ? `Sceau posé sur ${fr(nom)}\u202F: il tient plus d'une semaine sans rappel.`
    : `Mémoire mise à jour. ${fr(nom)} revient ${dansJours(b.jours)}.`
  if (b.etat === "deja") return `Déjà compté il y a moins de ${PAUSE_MIN} minutes\u202F: la mémoire avance une fois par séance. Bien joué pour la répétition.`
  return `Ce chapitre n'est pas dans ton programme.`
}

/** Le bloc « Teste-toi » de la page d'une fiche */
export function FicheQuiz({ quiz, meta }: { quiz: QA[]; meta: FicheMeta }) {
  const [rep, setRep] = useState<(Reponse | null)[]>(() => quiz.map(() => null))
  const [bilan, setBilan] = useState<Bilan | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  const all = rep.every(Boolean)
  const locked = bilan?.etat === "note" || bilan?.etat === "deja"
  const su = rep.filter(r => r === "savais").length

  const save = async (ajouter = false) => {
    setBusy(true); setErr(false)
    try {
      const b = await noterQuiz(meta.matiere, meta.titre, rep as Reponse[], { ajouter })
      setBilan(b)
      if (ajouter) window.dispatchEvent(new Event(PROGRAMME_EVENT))
    } catch { setErr(true) }
    setBusy(false)
  }
  // Dès que tout est noté, le chapitre est mis à jour tout seul
  useEffect(() => { if (all && !bilan && !busy && !err) save() }, [all]) // eslint-disable-line react-hooks/exhaustive-deps

  const again = () => { setRep(quiz.map(() => null)); setBilan(null); setErr(false) }

  return (
    <>
      <p className="-mt-1 mb-3 text-sm text-ink-2">Réponds dans ta tête, ouvre, puis dis honnêtement si tu savais. StudySeal fera revenir ce chapitre au bon moment.</p>
      <ul className="space-y-2.5">
        {quiz.map((q, i) => (
          <li key={i}>
            <details className="fiche-quiz rounded-2xl border border-line bg-[var(--paper)]">
              <summary className="flex min-h-12 items-start gap-3 px-4 py-3">
                <span aria-hidden className="mt-px font-display text-sm font-bold tabular-nums text-ink-2">Q{i + 1}</span>
                <Html html={q.q} className="min-w-0 flex-1 text-[15.5px] font-medium leading-snug text-ink" />
                {rep[i] ? <ScoreDots reponses={[rep[i]]} /> : null}
                <ChevronDown aria-hidden className="fiche-chev mt-0.5 h-4 w-4 flex-shrink-0 text-ink-2" />
              </summary>
              <div className="border-t border-line px-4 py-3 sm:pl-12">
                <Html html={q.r} className="text-[15px] leading-relaxed text-ink" />
                <div className="mt-3">
                  <p className="no-print mb-1.5 text-sm font-semibold text-ink">Tu savais&#8239;?</p>
                  <RatingButtons label={`Question ${i + 1} : tu savais ?`} value={rep[i]} disabled={locked || busy}
                    onChange={r => setRep(p => p.map((x, j) => j === i ? r : x))} />
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>

      <div aria-live="polite" className="no-print">
        {!all && rep.some(Boolean) && (
          <p className="mt-3 flex items-center gap-2 text-sm text-ink-2"><ScoreDots reponses={rep} /> {rep.filter(Boolean).length} sur {quiz.length} notées</p>
        )}
        {all && (
          <div className="mt-4 rounded-[1.25rem] border border-line bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <ScoreDots reponses={rep} />
              <p className="font-display text-lg font-bold text-ink">{su} sur {quiz.length} {su > 1 ? "sues" : "sue"}</p>
            </div>
            {busy && !bilan && <p className="mt-2 flex items-center gap-2 text-sm text-ink-2"><Loader2 className="h-4 w-4 animate-spin" /> Mise à jour de ta mémoire…</p>}
            {err && <p className="mt-2 text-sm text-ink">L&apos;enregistrement a échoué. <button type="button" onClick={() => save(bilan?.etat === "hors")} className="font-bold underline underline-offset-2">Réessayer</button></p>}
            {bilan && <p className="mt-2 text-[15px] text-ink">{bilanTexte(bilan, meta.titre)}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {bilan?.etat === "hors" && (
                <button type="button" onClick={() => save(true)} disabled={busy} className="ss-btn ss-btn-ink !min-h-11 text-sm disabled:opacity-60">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} L&apos;ajouter : il reviendra {dansJours(bilan.jours)}
                </button>
              )}
              {bilan?.etat === "note" && <Link href="/programme" className="ss-btn ss-btn-ghost !min-h-11 text-sm">Voir mon programme</Link>}
              {bilan && <button type="button" onClick={again} className="ss-btn ss-btn-ghost !min-h-11 text-sm"><RotateCcw className="h-4 w-4" /> Refaire</button>}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
