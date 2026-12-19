"use client"

// Une fiche prête à réviser. Trois cas :
//   · l'élève a payé → la fiche complète ;
//   · c'est la fiche offerte de la matière → un aperçu court, puis ce que contient la suite ;
//   · sinon → le titre, le résumé et ce que contient la fiche, avec « Débloquer ».
// La base ne renvoie le contenu complet qu'aux élèves qui ont payé : rien n'est caché seulement à l'écran.

import "katex/dist/katex.min.css"
import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ChevronDown, Gift, Lock, Plus, Printer, Loader2 } from "lucide-react"
import { motion, useReducedMotion } from "framer-motion"
import { getAccess } from "@/lib/acces"
import { getFiche, couleurMatiere, niveauLabel, sommaireTexte, type FicheApercu, type FicheContenu, type FicheMeta } from "@/lib/fiches"
import { getProgramme, addChapters } from "@/lib/programme"
import { cn } from "@/lib/utils"

type Loaded = NonNullable<Awaited<ReturnType<typeof getFiche>>>

const Html = ({ html, className, as: Tag = "div" }: { html: string; className?: string; as?: "div" | "span" | "p" }) =>
  <Tag className={cn("fiche-html", className)} dangerouslySetInnerHTML={{ __html: html }} />

export default function FichePage() {
  const { id } = useParams<{ id: string }>()
  const [state, setState] = useState<{ f: Loaded | null; paid: boolean } | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let live = true
    setState(null); setError(false)
    getAccess().catch(() => null).then(async a => {
      const paid = !!a?.paid
      const f = await getFiche(id, paid)
      if (live) setState({ f, paid })
    }).catch(() => live && setError(true))
    return () => { live = false }
  }, [id])

  if (error) return <p role="alert" className="p-6 text-ink">Impossible d&apos;ouvrir cette fiche. Vérifie ta connexion et réessaie.</p>
  if (!state) return <div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-2" aria-label="Chargement" /></div>
  if (!state.f) return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p className="font-display text-2xl font-bold text-ink">Cette fiche n&apos;existe pas.</p>
      <Link href="/fiches" className="ss-btn ss-btn-ink mt-6">Toutes les fiches</Link>
    </div>
  )
  return <Fiche f={state.f} paid={state.paid} />
}

function Fiche({ f, paid }: { f: Loaded; paid: boolean }) {
  const { meta, contenu } = f
  const reduce = useReducedMotion()
  const c = couleurMatiere(meta.matiere)
  const apercu = !contenu && meta.apercu ? meta.apercu : null

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href={`/fiches?niveau=${meta.niveau}&matiere=${encodeURIComponent(meta.matiere)}`}
          className="ss-press inline-flex min-h-11 items-center gap-1.5 rounded-full pr-3 text-sm font-semibold text-ink-2 hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> {meta.matiere} · {niveauLabel(meta.niveau)}
        </Link>
        {contenu && (
          <div className="flex items-center gap-2">
            <AddToProgramme meta={meta} />
            <button type="button" onClick={printFiche} className="ss-btn ss-btn-ghost !min-h-11 !px-3.5 text-sm" aria-label="Imprimer ou enregistrer en PDF">
              <Printer className="h-4 w-4" /> <span className="hidden sm:inline">Imprimer</span>
            </button>
          </div>
        )}
      </div>

      <motion.article initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", bounce: 0, duration: 0.45 }}
        className="fiche-sheet relative overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-[var(--shadow)]">
        <span aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${c}, color-mix(in srgb, ${c} 45%, #ffd400))` }} />
        <div className="p-5 pt-7 sm:p-9 sm:pt-10">
          <header>
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-ink-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1">
                <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: c }} />{meta.matiere}
              </span>
              <span className="rounded-full border border-line px-2.5 py-1">{niveauLabel(meta.niveau)}</span>
              {f.total > 0 && <span className="px-1 tabular-nums">Fiche {f.index} sur {f.total}</span>}
              {apercu && <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--pop)_30%,transparent)] px-2.5 py-1 text-ink"><Gift className="h-3.5 w-3.5" /> Aperçu offert</span>}
            </div>
            <h1 className="mt-4 font-display text-[clamp(1.75rem,4.2vw,2.6rem)] font-bold leading-[1.05] tracking-[-0.035em] text-ink">{meta.titre}</h1>
            <Html html={meta.resume} as="p" className="mt-3 max-w-2xl text-[16px] leading-relaxed text-ink-2 sm:text-[17px]" />
          </header>

          {contenu ? <Corps body={contenu} c={c} /> : apercu ? <Corps body={apercu} c={c} short /> : null}
        </div>

        {!contenu && <Verrou meta={meta} apercu={!!apercu} offerteId={f.offerteId} />}
      </motion.article>

      <nav aria-label="Fiches de la même matière" className="no-print mt-5 grid grid-cols-2 gap-3">
        {f.prev ? <Voisine href={f.prev.id} titre={f.prev.titre} dir="prev" /> : <span />}
        {f.next ? <Voisine href={f.next.id} titre={f.next.titre} dir="next" /> : <span />}
      </nav>
    </div>
  )
}

function Bloc({ label, c, children, id }: { label: string; c: string; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="mt-8 sm:mt-9">
      <h2 id={id} className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-ink-2">
        <span aria-hidden className="h-2.5 w-2.5 rotate-45 rounded-[3px]" style={{ background: c }} />{label}
      </h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Corps({ body, c, short }: { body: FicheContenu | FicheApercu; c: string; short?: boolean }) {
  const full = body as FicheContenu
  return (
    <>
      <div className="mt-7 rounded-[1.25rem] p-5 sm:p-6" style={{ background: `color-mix(in srgb, ${c} 9%, transparent)`, boxShadow: `inset 3px 0 0 ${c}` }}>
        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-ink-2">L&apos;idée</p>
        <Html html={body.idee} className="mt-2 text-[17px] font-medium leading-relaxed text-ink sm:text-lg" />
      </div>

      {body.savoir.length > 0 && (
        <Bloc label="À savoir" c={c} id="fiche-savoir">
          <ol className="space-y-3">
            {body.savoir.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span aria-hidden className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-ink"
                  style={{ background: `color-mix(in srgb, ${c} 16%, transparent)` }}>{i + 1}</span>
                <Html html={s} className="min-w-0 flex-1 pt-0.5 text-[15.5px] leading-relaxed text-ink" />
              </li>
            ))}
          </ol>
        </Bloc>
      )}

      {body.cles.length > 0 && (
        <Bloc label="Les clés" c={c} id="fiche-cles">
          <div className="grid gap-3 sm:grid-cols-2">
            {body.cles.map((k, i) => (
              <div key={i} className={cn("min-w-0 rounded-2xl border border-line bg-[var(--paper)] p-4", body.cles.length % 2 === 1 && i === body.cles.length - 1 && "sm:col-span-2")}>
                <Html html={k.k} className="text-[12.5px] font-bold text-ink-2" />
                <Html html={k.v} className="mt-1.5 text-[15.5px] leading-relaxed text-ink" />
              </div>
            ))}
          </div>
        </Bloc>
      )}

      {!short && full.methode && (
        <Bloc label="Méthode" c={c} id="fiche-methode">
          <Html html={full.methode.titre} as="p" className="font-display text-lg font-bold text-ink" />
          <ol className="relative mt-3 space-y-3 border-l-2 border-dashed border-line pl-5">
            {full.methode.etapes.map((e, i) => (
              <li key={i} className="relative">
                <span aria-hidden className="absolute -left-[1.95rem] top-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-line bg-surface text-[12px] font-bold text-ink">{i + 1}</span>
                <Html html={e} className="text-[15.5px] leading-relaxed text-ink" />
              </li>
            ))}
          </ol>
        </Bloc>
      )}

      {!short && full.piege && (
        <div className="mt-8 flex gap-3 rounded-[1.25rem] border border-[color-mix(in_srgb,var(--gold)_45%,transparent)] bg-[color-mix(in_srgb,var(--pop)_14%,transparent)] p-4 sm:p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-gold" aria-hidden />
          <div className="min-w-0">
            <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-ink-2">Le piège</p>
            <Html html={full.piege} className="mt-1 text-[15.5px] leading-relaxed text-ink" />
          </div>
        </div>
      )}

      {!short && full.exemple && (
        <Bloc label="Exemple" c={c} id="fiche-exemple">
          <Html html={full.exemple.enonce} className="text-[15.5px] font-medium leading-relaxed text-ink" />
          <details className="fiche-quiz mt-3 rounded-2xl border border-line">
            <summary className="flex min-h-11 items-center justify-between gap-2 px-4 text-sm font-semibold text-ink">
              Voir la correction <ChevronDown aria-hidden className="fiche-chev h-4 w-4 text-ink-2" />
            </summary>
            <div className="border-t border-line px-4 py-3"><Html html={full.exemple.solution} className="text-[15px] leading-relaxed text-ink" /></div>
          </details>
        </Bloc>
      )}

      {body.quiz.length > 0 && (
        <Bloc label="Teste-toi" c={c} id="fiche-quiz">
          <p className="-mt-1 mb-3 text-sm text-ink-2">Réponds dans ta tête avant d&apos;ouvrir : c&apos;est l&apos;effort de se souvenir qui fixe le cours.</p>
          <ul className="space-y-2.5">
            {body.quiz.map((q, i) => (
              <li key={i}>
                <details className="fiche-quiz rounded-2xl border border-line bg-[var(--paper)]">
                  <summary className="flex min-h-12 items-start gap-3 px-4 py-3">
                    <span aria-hidden className="mt-px font-display text-sm font-bold tabular-nums text-ink-2">Q{i + 1}</span>
                    <Html html={q.q} className="min-w-0 flex-1 text-[15.5px] font-medium leading-snug text-ink" />
                    <ChevronDown aria-hidden className="fiche-chev mt-0.5 h-4 w-4 flex-shrink-0 text-ink-2" />
                  </summary>
                  <div className="border-t border-line px-4 py-3 pl-12"><Html html={q.r} className="text-[15px] leading-relaxed text-ink" /></div>
                </details>
              </li>
            ))}
          </ul>
        </Bloc>
      )}

      {!short && full.memo && (
        <p className="mt-8 rounded-2xl border border-dashed border-line-strong px-4 py-3 text-center text-[15px] font-semibold text-ink"><Html html={full.memo} as="span" /></p>
      )}
    </>
  )
}

/** Ce qu'il y a dans la fiche complète, avec le bouton pour débloquer */
function Verrou({ meta, apercu, offerteId }: { meta: FicheMeta; apercu: boolean; offerteId: string | null }) {
  const items = sommaireTexte(meta.sommaire)
  return (
    <div className="no-print border-t border-line bg-[color-mix(in_srgb,var(--ink)_3%,transparent)] p-5 sm:p-9">
      {/* Les lignes floues suggèrent la suite de la feuille, sans rien en dévoiler */}
      <div aria-hidden className="pointer-events-none select-none space-y-2.5 blur-[5px]">
        {[92, 78, 85, 64].map((w, i) => <div key={i} className="h-3.5 rounded-full bg-[color-mix(in_srgb,var(--ink)_16%,transparent)]" style={{ width: `${w}%` }} />)}
      </div>
      <div className="mx-auto -mt-2 max-w-md text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#ff6a2e,#e0380d_55%,#b8260a)] text-[#fff] shadow-[0_12px_26px_-12px_rgba(212,47,11,.8)]">
          <Lock className="h-5 w-5" aria-hidden />
        </span>
        <h2 className="mt-4 font-display text-xl font-bold tracking-[-0.02em] text-ink text-balance">{apercu ? "La suite de la fiche" : "Cette fiche fait partie de l'accès à vie"}</h2>
        {items.length > 0 && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">Dans la fiche complète : {items.join(", ")}.</p>}
        <Link href="/payer" className="kz-cta mt-5 inline-flex min-h-12 items-center justify-center gap-2 px-6 font-semibold">
          Débloquer toutes les fiches · 5 €
        </Link>
        <p className="mt-2 text-[13px] text-ink-2">Un seul paiement, accès à vie. Toutes les matières, de la Seconde à la Terminale.</p>
        {!apercu && offerteId && offerteId !== meta.id && (
          <Link href={`/fiches/${offerteId}`} className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
            <Gift className="h-4 w-4" aria-hidden /> Lire la fiche offerte en {meta.matiere}
          </Link>
        )}
      </div>
    </div>
  )
}

function Voisine({ href, titre, dir }: { href: string; titre: string; dir: "prev" | "next" }) {
  return (
    <Link href={`/fiches/${href}`} className={cn("ss-card ss-lift flex min-h-16 flex-col justify-center gap-0.5 p-3.5 sm:p-4", dir === "next" && "text-right")}>
      <span className={cn("inline-flex items-center gap-1 text-[12px] font-semibold text-ink-2", dir === "next" && "justify-end")}>
        {dir === "prev" ? <><ArrowLeft className="h-3.5 w-3.5" /> Précédente</> : <>Suivante <ArrowRight className="h-3.5 w-3.5" /></>}
      </span>
      <span className="line-clamp-2 text-[14.5px] font-semibold leading-snug text-ink">{titre}</span>
    </Link>
  )
}

/** Ajoute le chapitre de la fiche au programme : StudySeal le fera revenir au bon moment */
function AddToProgramme({ meta }: { meta: FicheMeta }) {
  const [state, setState] = useState<"idle" | "busy" | "in" | "err">("idle")
  useEffect(() => {
    getProgramme().then(p => { if (p?.chapters.some(ch => ch.subject === meta.matiere && ch.name === meta.titre)) setState("in") }).catch(() => {})
  }, [meta.matiere, meta.titre])
  const add = async () => {
    setState("busy")
    try { await addChapters([{ subject: meta.matiere, name: meta.titre, level: "pasvu" }]); setState("in") } catch { setState("err") }
  }
  if (state === "in") return (
    <Link href="/programme" className="ss-btn ss-btn-ghost !min-h-11 !px-3.5 text-sm"><Check className="h-4 w-4 text-seal" /> Dans mon programme</Link>
  )
  return (
    <button type="button" onClick={add} disabled={state === "busy"} className="ss-btn ss-btn-ink !min-h-11 !px-3.5 text-sm disabled:opacity-60">
      {state === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
      {state === "err" ? "Réessayer" : "Ajouter à mon programme"}
    </button>
  )
}

function printFiche() {
  document.querySelectorAll<HTMLDetailsElement>(".fiche-sheet details").forEach(d => { d.open = true })
  window.print()
}
