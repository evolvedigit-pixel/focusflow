"use client"

// La bibliothèque des fiches prêtes : on choisit sa classe, une matière, et on ouvre une fiche.

import { Suspense, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, Gift, Library, Lock, Loader2, Search, X } from "lucide-react"
import "katex/dist/katex.min.css"
import { PageHero, Em } from "@/components/app-motion"
import { getAccess, type Access } from "@/lib/acces"
import { getPrefs, loadPrefs, savePrefs } from "@/lib/prefs"
import { listFiches, NIVEAUX, isNiveau, niveauLabel, couleurMatiere, sommaireTexte, type FicheMeta, type Niveau } from "@/lib/fiches"
import { cn } from "@/lib/utils"

export default function FichesPage() {
  return <Suspense fallback={<Spinner />}><Bibliotheque /></Suspense>
}

const Spinner = () => <div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-2" aria-label="Chargement" /></div>

function Bibliotheque() {
  const router = useRouter()
  const params = useSearchParams()
  const fromUrl = params.get("niveau")
  const [niveau, setNiveau] = useState<Niveau | null>(isNiveau(fromUrl) ? fromUrl : null)
  const [matiere, setMatiere] = useState<string | null>(params.get("matiere"))
  const [q, setQ] = useState("")
  const [fiches, setFiches] = useState<FicheMeta[] | null>(null)
  const [access, setAccess] = useState<Access | null>(null)
  const [error, setError] = useState(false)

  // Classe : celle de l'adresse, sinon celle choisie à l'inscription, sinon Terminale
  useEffect(() => {
    if (niveau) return
    const known = getPrefs().niveau
    if (isNiveau(known)) { setNiveau(known); return }
    loadPrefs().then(p => setNiveau(isNiveau(p.niveau) ? p.niveau : "terminale")).catch(() => setNiveau("terminale"))
  }, [niveau])

  useEffect(() => { getAccess().then(setAccess).catch(() => {}) }, [])
  useEffect(() => {
    if (!niveau) return
    let live = true
    setFiches(null); setError(false)
    listFiches(niveau).then(f => live && setFiches(f)).catch(() => live && setError(true))
    return () => { live = false }
  }, [niveau])

  const choose = (n: Niveau) => {
    setNiveau(n); setMatiere(null); setQ("")
    router.replace(`/fiches?niveau=${n}`, { scroll: false })
    if (getPrefs().niveau !== n) savePrefs({ niveau: n }).catch(() => {})
  }

  const matieres = useMemo(() => {
    const m = new Map<string, number>()
    for (const f of fiches ?? []) m.set(f.matiere, (m.get(f.matiere) ?? 0) + 1)
    return [...m.entries()]
  }, [fiches])

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (fiches ?? []).filter(f => (!matiere || f.matiere === matiere) && (!needle || f.titre.toLowerCase().includes(needle) || f.matiere.toLowerCase().includes(needle)))
  }, [fiches, matiere, q])

  const groups = useMemo(() => {
    const g = new Map<string, FicheMeta[]>()
    for (const f of shown) g.set(f.matiere, [...(g.get(f.matiere) ?? []), f])
    return [...g.entries()]
  }, [shown])

  const paid = !!access?.paid
  const total = fiches?.length ?? 0
  const offertes = (fiches ?? []).filter(f => f.apercu && (!matiere || f.matiere === matiere))

  return (
    <div className="space-y-6">
      <PageHero compact kicker="Réviser · Fiches" icon={Library}
        title={<>Le cours, <Em>en une page.</Em></>}
        sub="Une fiche par chapitre du programme : l'essentiel, la méthode, le piège, et des questions pour vérifier."
        stats={fiches ? [{ value: total, label: `fiche${total > 1 ? "s" : ""} de ${niveauLabel(niveau)}` }, { value: matieres.length, label: matieres.length > 1 ? "matières" : "matière" }] : undefined} />

      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Ta classe" className="inline-flex rounded-full border border-line bg-surface p-1 shadow-[var(--shadow)]">
          {NIVEAUX.map(n => (
            <button key={n.id} type="button" role="radio" aria-checked={niveau === n.id} onClick={() => choose(n.id)}
              className={cn("ss-press min-h-10 rounded-full px-4 text-sm font-semibold sm:px-5",
                niveau === n.id ? "bg-[linear-gradient(135deg,#ff6a2e,#e0380d_55%,#b8260a)] text-[#fff] shadow-[0_8px_18px_-10px_rgba(212,47,11,.9)]" : "text-ink-2 hover:text-ink")}>
              {n.label}
            </button>
          ))}
        </div>
        <label className="relative min-w-[12rem] flex-1 sm:max-w-xs">
          <span className="sr-only">Chercher une fiche</span>
          <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Chercher une fiche…" type="search"
            className="min-h-11 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-ink-2 focus:border-ink focus:outline-none" />
        </label>
      </div>

      {access && !paid && offertes.length > 0 && (
        <div className="rounded-[1.4rem] border border-line bg-surface p-4 shadow-[var(--shadow)] sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--pop)_32%,transparent)] text-ink"><Gift className="h-5 w-5" aria-hidden /></span>
            <p className="min-w-0 flex-1 text-sm leading-relaxed text-ink">
              <b>Pendant ton essai, une fiche par matière est offerte.</b>{" "}
              <span className="text-ink-2">Les autres s&apos;ouvrent avec l&apos;accès à vie.</span>
            </p>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2 sm:pl-[3.25rem]">
            {offertes.map(f => (
              <li key={f.id} className="min-w-0 max-w-full">
                <Link href={`/fiches/${f.id}`} className="ss-press inline-flex min-h-10 max-w-full items-center gap-2 rounded-full border border-line bg-[var(--paper)] px-3.5 text-sm font-semibold text-ink hover:border-line-strong">
                  <span aria-hidden className="h-2 w-2 flex-shrink-0 rounded-full" style={{ background: couleurMatiere(f.matiere) }} />
                  <span className="truncate">{`${f.matiere} · ${f.titre}`}</span>
                  <ArrowRight className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {matieres.length > 1 && (
        <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <div role="group" aria-label="Matière" className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
            <Chip on={!matiere} onClick={() => setMatiere(null)}>Toutes</Chip>
            {matieres.map(([m, n]) => (
              <Chip key={m} on={matiere === m} onClick={() => setMatiere(matiere === m ? null : m)}>
                <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: couleurMatiere(m) }} />{m}<span className="text-ink-2">{n}</span>
              </Chip>
            ))}
          </div>
        </div>
      )}

      {error ? <p role="alert" className="text-ink">Impossible de charger les fiches. Vérifie ta connexion et réessaie.</p>
        : !fiches ? <Spinner />
        : total === 0 ? (
          <div className="ss-card p-8 text-center">
            <p className="font-display text-xl font-bold text-ink">Les fiches de {niveauLabel(niveau)} arrivent.</p>
            <p className="mt-2 text-sm text-ink-2">En attendant, tu peux lire celles des autres classes.</p>
          </div>
        ) : groups.length === 0 ? (
          <div className="ss-card flex flex-col items-center gap-3 p-8 text-center">
            <p className="font-semibold text-ink">Aucune fiche ne correspond à « {q} ».</p>
            <button type="button" onClick={() => { setQ(""); setMatiere(null) }} className="ss-btn ss-btn-ghost text-sm"><X className="h-4 w-4" /> Tout afficher</button>
          </div>
        ) : (
          <div className="space-y-9">
            {groups.map(([m, list]) => (
              <section key={m} aria-labelledby={`m-${slug(m)}`}>
                <h2 id={`m-${slug(m)}`} className="mb-3 flex items-baseline gap-2.5 font-display text-2xl font-bold tracking-[-0.03em] text-ink">
                  <span aria-hidden className="h-3 w-3 translate-y-[-2px] rotate-45 rounded-[3px]" style={{ background: couleurMatiere(m) }} />
                  {m}<span className="text-base font-semibold text-ink-2">{list.length}</span>
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map(f => <li key={f.id} className="min-w-0"><Carte f={f} paid={paid} /></li>)}
                </ul>
              </section>
            ))}
          </div>
        )}
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn("ss-press inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-semibold",
        on ? "border-ink bg-ink text-[var(--paper)] [&_.text-ink-2]:text-[color-mix(in_srgb,var(--paper)_70%,transparent)]" : "border-line bg-surface text-ink hover:border-line-strong")}>
      {children}
    </button>
  )
}

function Carte({ f, paid }: { f: FicheMeta; paid: boolean }) {
  const c = couleurMatiere(f.matiere)
  const offerte = !!f.apercu
  return (
    <Link href={`/fiches/${f.id}`}
      className="ss-card ss-lift relative flex h-full min-h-[10.5rem] flex-col overflow-hidden p-4 pt-5 sm:p-5 sm:pt-6">
      <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: c }} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-bold tabular-nums text-ink-2">Fiche {String(f.ordre).padStart(2, "0")}</span>
        {!paid && (offerte
          ? <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--pop)_32%,transparent)] px-2 py-0.5 text-[12px] font-bold text-ink"><Gift className="h-3.5 w-3.5" aria-hidden /> Offerte</span>
          : <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-ink-2"><Lock className="h-3.5 w-3.5" aria-hidden /> Accès à vie</span>)}
      </div>
      <h3 className="mt-2 font-display text-[1.1rem] font-bold leading-snug tracking-[-0.02em] text-ink">{f.titre}</h3>
      <p className="fiche-html mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-2" dangerouslySetInnerHTML={{ __html: f.resume }} />
      <p className="mt-auto pt-3 text-[12px] font-semibold text-ink-2">{sommaireTexte(f.sommaire, true).join(" · ")}</p>
    </Link>
  )
}

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-")
