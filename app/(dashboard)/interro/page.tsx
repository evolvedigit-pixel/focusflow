"use client"

// L'interro du soir : quelques questions mélangées, tirées des chapitres qui s'effacent.
//   /interro                → 5 questions sur les chapitres les plus fragiles du programme ;
//   /interro?fiche=<id>     → rappel express sur un chapitre (contrôle, révision du matin) ;
//   /interro?chapitre=<id>  → chapitre sans fiche : 5 minutes pour écrire de mémoire, puis on compare.
// Chaque réponse notée par l'élève met à jour la mémoire du chapitre (lib/rappel.ts).

import "katex/dist/katex.min.css"
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowRight, Eye, Library, Loader2, PenLine, RotateCcw, Sparkles, Timer } from "lucide-react"
import { getAccess } from "@/lib/acces"
import { getProgramme } from "@/lib/programme"
import { retention, type Chapter } from "@/lib/memoire"
import { getPrefs } from "@/lib/prefs"
import { ficheCatalog, ficheIndex, getQuizzes, couleurMatiere, type QA } from "@/lib/fiches"
import { dejaCompte, noterQuiz, dansJours, type Bilan, type Reponse } from "@/lib/rappel"
import { Html, RatingButtons, ScoreDots, bilanTexte } from "@/components/quiz-memoire"
import { PageHero, Em } from "@/components/app-motion"
import { cn, fr } from "@/lib/utils"

type Item = { ficheId: string; subject: string; name: string; qa: QA }
type Setup =
  | { kind: "quiz"; items: Item[]; titre: string; chapters: Chapter[]; focus: boolean; paid: boolean }
  | { kind: "libre"; chapter: Chapter }
  | { kind: "vide"; raison: "programme" | "fiches" | "questions" | "repos" | "introuvable" }

const N = 5

function shuffle<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

async function prepare(fiche: string | null, chapitre: string | null): Promise<Setup> {
  const [access, prog] = await Promise.all([getAccess().catch(() => null), getProgramme()])
  const paid = !!access?.paid
  const chapters = prog?.chapters ?? []

  // Un chapitre précis, sans fiche : rappel libre
  if (chapitre) {
    const ch = chapters.find(c => c.id === chapitre)
    if (!ch) return { kind: "vide", raison: "introuvable" }
    const id = (await ficheIndex(getPrefs().niveau)).get(`${ch.subject}|${ch.name}`)
    if (!id) return { kind: "libre", chapter: ch }
    fiche = id
  }

  // Une fiche précise : toutes ses questions
  if (fiche) {
    const meta = (await ficheCatalog()).find(f => f.id === fiche)
    if (!meta) return { kind: "vide", raison: "introuvable" }
    const qs = (await getQuizzes([meta.id], paid)).get(meta.id) ?? []
    if (!qs.length) return { kind: "vide", raison: "questions" }
    return {
      kind: "quiz", focus: true, titre: meta.titre, chapters, paid,
      items: shuffle(qs).slice(0, N).map(qa => ({ ficheId: meta.id, subject: meta.matiere, name: meta.titre, qa })),
    }
  }

  // L'interro du soir : les chapitres qui s'effacent d'abord, ceux jamais vus en dernier
  if (!chapters.length) return { kind: "vide", raison: "programme" }
  const idx = await ficheIndex(getPrefs().niveau)
  const avecFiche = chapters
    .map(c => ({ c, id: idx.get(`${c.subject}|${c.name}`) }))
    .filter((x): x is { c: Chapter; id: string } => !!x.id)
  if (!avecFiche.length) return { kind: "vide", raison: "fiches" }
  const pool = avecFiche
    .filter(x => !dejaCompte(x.c))
    .sort((a, b) => (a.c.last_reviewed ? retention(a.c) : 2) - (b.c.last_reviewed ? retention(b.c) : 2))
    .slice(0, 10)
  if (!pool.length) return { kind: "vide", raison: "repos" }
  const quizzes = await getQuizzes(pool.map(x => x.id), paid)
  const choisis = pool.filter(x => quizzes.get(x.id)?.length).slice(0, N)
  if (!choisis.length) return { kind: "vide", raison: "questions" }
  // Une question par chapitre, puis on complète jusqu'à 5 avec d'autres questions des mêmes chapitres
  const restes = choisis.map(x => shuffle(quizzes.get(x.id)!))
  const items: Item[] = []
  for (let tour = 0; items.length < N && restes.some(r => r.length); tour++) {
    choisis.forEach((x, k) => { const qa = restes[k].shift(); if (qa && items.length < N) items.push({ ficheId: x.id, subject: x.c.subject, name: x.c.name, qa }) })
  }
  return { kind: "quiz", focus: false, titre: "L'interro du soir", chapters, paid, items: shuffle(items) }
}

function Interro() {
  const params = useSearchParams()
  const fiche = params.get("fiche"), chapitre = params.get("chapitre")
  const [setup, setSetup] = useState<Setup | null>(null)
  const [error, setError] = useState(false)
  const [run, setRun] = useState(0)

  useEffect(() => {
    let live = true
    setSetup(null); setError(false)
    prepare(fiche, chapitre).then(s => live && setSetup(s)).catch(() => live && setError(true))
    return () => { live = false }
  }, [fiche, chapitre, run])

  if (error) return <p role="alert" className="p-6 text-ink">Impossible de préparer l&apos;interro. Vérifie ta connexion et réessaie.</p>
  if (!setup) return <div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-2" aria-label="Préparation de l'interro" /></div>
  if (setup.kind === "vide") return <Vide raison={setup.raison} />
  if (setup.kind === "libre") return <Libre chapter={setup.chapter} />
  return <Quiz key={run} setup={setup} again={() => setRun(r => r + 1)} />
}

export default function InterroPage() {
  return <Suspense fallback={<div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-2" /></div>}><Interro /></Suspense>
}

function Vide({ raison }: { raison: "programme" | "fiches" | "questions" | "repos" | "introuvable" }) {
  const t = {
    programme: { h: "Ton programme est vide.", p: "L'interro pioche dans les chapitres de ton programme. Ajoute-les d'abord.", href: "/programme", cta: "Construire mon programme" },
    fiches: { h: "Aucun de tes chapitres n'a de fiche.", p: "L'interro utilise les questions des fiches. Ajoute à ton programme des chapitres depuis la bibliothèque.", href: "/fiches", cta: "Voir les fiches" },
    questions: { h: "Pas encore de questions pour toi.", p: "Les questions viennent des fiches. Sans l'accès à vie, seule la fiche offerte de chaque matière en a.", href: "/payer", cta: "Débloquer les fiches · 5 €" },
    repos: { h: "Tout vient d'être revu.", p: "Tes chapitres avec une fiche ont été travaillés il y a moins de 30 minutes. Reviens plus tard : c'est l'oubli qui rend le rappel utile.", href: "/dashboard", cta: "Retour à Aujourd'hui" },
    introuvable: { h: "Ce chapitre est introuvable.", p: "Il a peut-être été retiré de ton programme.", href: "/programme", cta: "Mon programme" },
  }[raison]
  return (
    <div className="mx-auto max-w-xl py-14 text-center">
      <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">{t.h}</h1>
      <p className="mx-auto mt-3 max-w-md text-ink-2">{t.p}</p>
      <Link href={t.href} className="ss-btn ss-btn-ink mt-6">{t.cta} <ArrowRight className="ss-arrow h-4 w-4" /></Link>
    </div>
  )
}

function Quiz({ setup, again }: { setup: Extract<Setup, { kind: "quiz" }>; again: () => void }) {
  const { items } = setup
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const [shown, setShown] = useState(false)
  const [rep, setRep] = useState<(Reponse | null)[]>(() => items.map(() => null))
  const [bilans, setBilans] = useState<{ name: string; subject: string; ficheId: string; reps: Reponse[]; bilan: Bilan | null; err?: boolean }[] | null>(null)
  const [adding, setAdding] = useState<string | null>(null)
  const answerRef = useRef<HTMLDivElement>(null)
  const done = i >= items.length
  const it = items[Math.min(i, items.length - 1)]

  const answer = useCallback((r: Reponse) => {
    setRep(p => p.map((x, j) => j === i ? r : x))
    setShown(false)
    setI(n => n + 1)
  }, [i])

  // Clavier : espace pour voir la réponse, 1 · 2 · 3 pour répondre
  useEffect(() => {
    if (done) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, button, a")) return
      if (!shown && (e.key === " " || e.key === "Enter")) { e.preventDefault(); setShown(true) }
      else if (shown && ["1", "2", "3"].includes(e.key)) answer((["pas", "hesitais", "savais"] as Reponse[])[Number(e.key) - 1])
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [shown, done, answer])
  useEffect(() => { if (shown) answerRef.current?.focus() }, [shown])

  // Fin : une révision par chapitre, notée d'après ses réponses
  useEffect(() => {
    if (!done || bilans) return
    const groups = new Map<string, { name: string; subject: string; ficheId: string; reps: Reponse[] }>()
    items.forEach((x, k) => {
      const key = `${x.subject}|${x.name}`
      const g = groups.get(key) ?? { name: x.name, subject: x.subject, ficheId: x.ficheId, reps: [] }
      g.reps.push(rep[k]!); groups.set(key, g)
    })
    const list = [...groups.values()]
    setBilans(list.map(g => ({ ...g, bilan: null })))
    ;(async () => {
      for (const g of list) {
        let res: Bilan | null = null, err = false
        try { res = await noterQuiz(g.subject, g.name, g.reps, { chapters: setup.chapters }) } catch { err = true }
        setBilans(prev => prev?.map(b => b.name === g.name && b.subject === g.subject ? { ...b, bilan: res, err } : b) ?? null)
      }
    })()
  }, [done]) // eslint-disable-line react-hooks/exhaustive-deps

  const add = async (b: { name: string; subject: string; reps: Reponse[] }) => {
    setAdding(b.name)
    try {
      const res = await noterQuiz(b.subject, b.name, b.reps, { chapters: setup.chapters, ajouter: true })
      setBilans(prev => prev?.map(x => x.name === b.name && x.subject === b.subject ? { ...x, bilan: res } : x) ?? null)
    } catch {}
    setAdding(null)
  }

  const su = rep.filter(r => r === "savais").length
  const c = couleurMatiere(it.subject)

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHero compact kicker={setup.focus ? "Rappel express" : "Interro du soir"} icon={Sparkles}
        title={setup.focus ? <>{setup.titre}</> : <>{items.length} question{items.length > 1 ? "s" : ""}, <Em>de mémoire.</Em></>}
        sub={setup.focus ? "Réponds de tête avant de regarder : c'est l'effort qui fixe le chapitre."
          : !setup.paid && items.length < N ? "Pendant l'essai, l'interro pioche dans les fiches offertes." : "Tirées des chapitres qui s'effacent. Ton programme suit tes réponses."} />

      {!done ? (
        <section aria-label={`Question ${i + 1} sur ${items.length}`}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex flex-1 gap-1.5" aria-hidden>
              {items.map((_, k) => (
                <span key={k} className={cn("h-1.5 flex-1 rounded-full", k < i ? (rep[k] === "savais" ? "bg-brand" : rep[k] === "hesitais" ? "bg-gold" : "bg-[var(--seal)]") : k === i ? "bg-ink-2" : "bg-line")} />
              ))}
            </div>
            <span className="text-sm font-bold tabular-nums text-ink-2">{i + 1} / {items.length}</span>
          </div>

          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={i} initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }}
              className="ss-card relative overflow-hidden p-5 sm:p-7">
              <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: c }} />
              <p className="flex flex-wrap items-center gap-2 text-[12.5px] font-semibold text-ink-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1"><span aria-hidden className="h-2 w-2 rounded-full" style={{ background: c }} />{it.subject}</span>
                {!setup.focus && <span className="line-clamp-1">{fr(it.name)}</span>}
              </p>
              <Html html={it.qa.q} className="mt-4 font-display text-[clamp(1.25rem,3vw,1.6rem)] font-bold leading-snug tracking-[-0.02em] text-ink" />

              {!shown ? (
                <button type="button" onClick={() => setShown(true)} className="ss-btn ss-btn-ink mt-6 min-h-12 w-full text-[15px] sm:w-auto">
                  <Eye className="h-4 w-4" /> Voir la réponse
                </button>
              ) : (
                <div className="mt-5">
                  <div ref={answerRef} tabIndex={-1} className="rounded-2xl bg-[var(--paper)] p-4 outline-none">
                    <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-ink-2">Réponse</p>
                    <Html html={it.qa.r} className="mt-1.5 text-[16px] leading-relaxed text-ink" />
                  </div>
                  <p className="mb-2 mt-4 text-sm font-semibold text-ink">Tu savais&nbsp;?</p>
                  <RatingButtons big label="Tu savais ?" value={null} onChange={answer} />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          <p className="mt-3 hidden text-center text-xs text-ink-2 sm:block">Clavier : espace pour la réponse, puis 1, 2 ou 3.</p>
        </section>
      ) : (
        <section aria-labelledby="bilan-titre" className="ss-card p-5 sm:p-7" aria-live="polite">
          <div className="flex flex-wrap items-center gap-3">
            <ScoreDots reponses={rep} />
            <h2 id="bilan-titre" className="font-display text-2xl font-bold tracking-[-0.02em] text-ink">{su} sur {items.length} {su > 1 ? "sues" : "sue"}</h2>
          </div>
          <p className="mt-1 text-sm text-ink-2">{su === items.length ? "Tout est là. Ces chapitres reviendront plus tard." : "Ce que tu as raté reviendra plus tôt : c'est fait pour ça."}</p>
          <ul className="mt-5 space-y-2.5">
            {(bilans ?? []).map(b => (
              <li key={`${b.subject}|${b.name}`} className="rounded-2xl border border-line p-3.5">
                <div className="flex items-start gap-3">
                  <span aria-hidden className="mt-1.5 h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: couleurMatiere(b.subject) }} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 font-semibold text-ink">{fr(b.name)} <ScoreDots reponses={b.reps} /></p>
                    <p className="mt-0.5 text-sm text-ink-2">
                      {b.err ? "L'enregistrement a échoué." : !b.bilan ? <span className="inline-flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Mise à jour…</span> : bilanTexte(b.bilan, b.name)}
                    </p>
                    {b.bilan?.etat === "hors" && (
                      <button type="button" disabled={adding === b.name} onClick={() => add(b)} className="ss-btn ss-btn-ghost mt-2 !min-h-10 text-sm">
                        {adding === b.name ? <Loader2 className="h-4 w-4 animate-spin" /> : null} L&apos;ajouter à mon programme · revient {dansJours(b.bilan.jours)}
                      </button>
                    )}
                  </div>
                  <Link href={`/fiches/${b.ficheId}`} aria-label={`Relire la fiche ${b.name}`} className="ss-press inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-ink-2 hover:bg-muted hover:text-ink"><Library className="h-4 w-4" /></Link>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/dashboard" className="ss-btn ss-btn-ink">Retour à Aujourd&apos;hui</Link>
            {setup.focus
              ? <button type="button" onClick={again} className="ss-btn ss-btn-ghost"><RotateCcw className="h-4 w-4" /> Refaire</button>
              : <Link href="/programme" className="ss-btn ss-btn-ghost">Mon programme</Link>}
          </div>
        </section>
      )}
    </div>
  )
}

/** Chapitre sans fiche : 5 minutes pour écrire de mémoire tout ce qu'on sait, puis on compare au cours */
function Libre({ chapter }: { chapter: Chapter }) {
  const DUREE = 5 * 60
  const [start, setStart] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const [fini, setFini] = useState(false)
  const [bilan, setBilan] = useState<Bilan | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (start == null || fini) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [start, fini])
  const left = start == null ? DUREE : Math.max(0, DUREE - Math.floor((now - start) / 1000))
  useEffect(() => { if (start != null && left === 0) setFini(true) }, [left, start])
  const mmss = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`
  const choix = useMemo(() => [
    { r: "pas" as Reponse, t: "Presque rien" }, { r: "hesitais" as Reponse, t: "À peu près la moitié" }, { r: "savais" as Reponse, t: "Presque tout" },
  ], [])
  const noter = async (r: Reponse) => {
    setBusy(true)
    try { setBilan(await noterQuiz(chapter.subject, chapter.name, [r, r], { chapters: [chapter] })) } catch {}
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHero compact kicker="Rappel express" icon={PenLine} title={<>{fr(chapter.name)}</>}
        sub="Ce chapitre n'a pas de fiche : on fait le rappel le plus efficace qui soit. Écris de mémoire, puis compare." />
      <section className="ss-card p-5 sm:p-7">
        <ol className="space-y-2 text-[15px] text-ink">
          <li><b>1.</b> Prends une feuille. Pendant 5 minutes, écris tout ce que tu sais sur ce chapitre, sans regarder.</li>
          <li><b>2.</b> Ouvre ton cours et compare : entoure ce que tu avais oublié.</li>
          <li><b>3.</b> Dis combien tu avais retrouvé. Ton programme s&apos;ajuste.</li>
        </ol>
        <div className="mt-6 flex flex-col items-center gap-4">
          <p role="timer" aria-label={`${Math.floor(left / 60)} minutes ${left % 60} secondes`} className="font-display text-6xl font-bold tabular-nums tracking-[-0.04em] text-ink">{mmss}</p>
          {start == null
            ? <button type="button" onClick={() => { setStart(Date.now()); setNow(Date.now()) }} className="kz-cta inline-flex min-h-12 items-center gap-2 px-7 font-semibold"><Timer className="h-4 w-4" /> Lancer les 5 minutes</button>
            : !fini && <button type="button" onClick={() => setFini(true)} className="ss-btn ss-btn-ghost">J&apos;ai fini</button>}
        </div>
        {fini && (
          <div className="mt-6" aria-live="polite">
            {!bilan ? (
              <>
                <p className="mb-2 text-sm font-semibold text-ink">Après comparaison avec ton cours, tu avais retrouvé…</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {choix.map(x => <button key={x.r} type="button" disabled={busy} onClick={() => noter(x.r)} className="kz-btn min-h-12 rounded-xl border-2 border-line bg-surface px-3 text-sm font-bold text-ink hover:border-ink">{x.t}</button>)}
                </div>
              </>
            ) : (
              <>
                <p className="text-[15px] text-ink">{bilanTexte(bilan, chapter.name)}</p>
                <Link href="/dashboard" className="ss-btn ss-btn-ink mt-4">Retour à Aujourd&apos;hui</Link>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
