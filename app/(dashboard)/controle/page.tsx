"use client"

// Contrôles : l'élève annonce un contrôle (chapitre + date), StudySeal pose les étapes jusqu'au jour J.
// Les contrôles sont rangés dans ses préférences ; le chapitre entre dans son programme pour que
// chaque révision coche l'étape du jour toute seule.

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { motion, useReducedMotion } from "framer-motion"
import { CalendarCheck, Loader2, Trash2 } from "lucide-react"
import { getProgramme, addChapters } from "@/lib/programme"
import type { Chapter } from "@/lib/memoire"
import { usePrefs } from "@/lib/prefs"
import { ficheCatalog, niveauLabel, isNiveau, type FicheLite } from "@/lib/fiches"
import { aVenir, addDays, ajouterControle, chapitreDe, quand, retirerControle, today, type Controle } from "@/lib/controles"
import { EtapesFrise, titreControle } from "@/components/controle"
import { PageHero, Em } from "@/components/app-motion"
import { cn, fr } from "@/lib/utils"

const chip = (on: boolean) => cn("kz-btn min-h-11 rounded-full border px-4 text-sm font-semibold",
  on ? "border-transparent bg-[linear-gradient(135deg,#ff6a2e,#d42f0b)] text-[#fff] shadow-[0_10px_22px_-12px_rgba(212,47,11,.8)]" : "border-line-strong text-ink-2 hover:border-ink hover:text-ink")

function Controles() {
  const params = useSearchParams()
  const { prefs, ready } = usePrefs()
  const [chapters, setChapters] = useState<Chapter[] | null>(null)
  const [catalog, setCatalog] = useState<FicheLite[]>([])
  const [error, setError] = useState(false)

  const reload = () => getProgramme().then(p => setChapters(p?.chapters ?? [])).catch(() => setError(true))
  useEffect(() => {
    reload()
    ficheCatalog().then(setCatalog).catch(() => {})
  }, [])

  if (error) return <p role="alert" className="p-6 text-ink">Impossible de charger tes contrôles. Réessaie dans un instant.</p>
  if (!chapters || !ready) return <div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-2" aria-label="Chargement" /></div>

  const list = aVenir(prefs.controles)
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHero compact kicker="Contrôles" icon={CalendarCheck}
        title={<>Un contrôle&#8239;? <Em>On prépare le jour J.</Em></>}
        sub="Le chapitre et la date suffisent : StudySeal pose les étapes jusqu'à la copie." />

      <AjoutForm chapters={chapters} catalog={catalog} niveau={prefs.niveau} preFiche={params.get("fiche")} onAdded={reload} />

      {list.length > 0 && (
        <section aria-labelledby="mes-controles" className="space-y-4">
          <h2 id="mes-controles" className="font-display text-xl font-bold tracking-[-0.02em] text-ink">Mes contrôles</h2>
          {list.map(c => <ControleBloc key={c.id} c={c} ch={chapitreDe(c, chapters)} />)}
        </section>
      )}
    </div>
  )
}

export default function ControlePage() {
  return <Suspense fallback={<div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-2" /></div>}><Controles /></Suspense>
}

function ControleBloc({ c, ch }: { c: Controle; ch: Chapter | null }) {
  const reduce = useReducedMotion()
  const [busy, setBusy] = useState(false)
  return (
    <motion.article initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", bounce: 0, duration: 0.4 }}
      className="ss-card p-5 sm:p-6" aria-labelledby={`c-${c.id}`}>
      <div className="mb-4 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-seal">{titreControle(c)}</p>
          <h3 id={`c-${c.id}`} className="font-display text-lg font-bold leading-snug text-ink">{fr(c.name)}</h3>
          <p className="text-sm text-ink-2">{c.subject}{c.ficheId ? <> · <Link href={`/fiches/${c.ficheId}`} className="underline decoration-line-strong underline-offset-4 hover:text-ink">la fiche</Link></> : null}</p>
        </div>
        <button type="button" disabled={busy} aria-label={`Retirer le contrôle ${c.name}`}
          onClick={async () => { if (!confirm(`Retirer le contrôle « ${c.name} » ?`)) return; setBusy(true); try { await retirerControle(c.id) } catch {} setBusy(false) }}
          className="inline-flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-ink-2 hover:bg-muted hover:text-ink">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
      <EtapesFrise c={c} ch={ch} />
    </motion.article>
  )
}

function AjoutForm({ chapters, catalog, niveau, preFiche, onAdded }: {
  chapters: Chapter[]; catalog: FicheLite[]; niveau: string | undefined; preFiche: string | null; onAdded: () => void
}) {
  const ref = today()
  const [choix, setChoix] = useState<string>("")
  const [autreMatiere, setAutreMatiere] = useState("")
  const [autreNom, setAutreNom] = useState("")
  const [date, setDate] = useState(addDays(ref, 1))
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const preChoisi = useRef(false)

  const classe = isNiveau(niveau) ? niveau : null
  const fichesClasse = useMemo(() => catalog.filter(f => !classe || f.niveau === classe), [catalog, classe])
  const ficheDe = useMemo(() => {
    const m = new Map<string, string>()
    for (const f of catalog) { const k = `${f.matiere}|${f.titre}`; if (!m.has(k) || f.niveau === classe) m.set(k, f.id) }
    return m
  }, [catalog, classe])
  // Les fiches déjà dans le programme n'apparaissent qu'une fois, côté programme
  const horsProgramme = fichesClasse.filter(f => !chapters.some(c => c.subject === f.matiere && c.name === f.titre))
  const parMatiere = useMemo(() => {
    const m = new Map<string, FicheLite[]>()
    for (const f of horsProgramme) m.set(f.matiere, [...(m.get(f.matiere) ?? []), f])
    return [...m.entries()]
  }, [horsProgramme])

  // Arrivée depuis une fiche (« Un contrôle ? ») : elle est déjà choisie
  useEffect(() => {
    if (!preFiche || preChoisi.current || !catalog.length) return
    const f = catalog.find(x => x.id === preFiche)
    if (!f) return
    const ch = chapters.find(c => c.subject === f.matiere && c.name === f.titre)
    preChoisi.current = true
    setChoix(ch ? `p:${ch.id}` : `f:${f.id}`)
  }, [preFiche, catalog, chapters])

  const dates: [string, string][] = [[addDays(ref, 1), "Demain"], [addDays(ref, 2), "Après-demain"], [addDays(ref, 7), "Dans une semaine"]]

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    let subject = "", name = "", ficheId: string | null = null
    if (choix.startsWith("p:")) {
      const ch = chapters.find(c => c.id === choix.slice(2)); if (!ch) return
      subject = ch.subject; name = ch.name; ficheId = ficheDe.get(`${subject}|${name}`) ?? null
    } else if (choix.startsWith("f:")) {
      const f = catalog.find(x => x.id === choix.slice(2)); if (!f) return
      subject = f.matiere; name = f.titre; ficheId = f.id
    } else if (choix === "autre") {
      subject = autreMatiere.trim(); name = autreNom.trim()
      if (!subject || !name) { setMsg("Indique la matière et le chapitre."); return }
    } else { setMsg("Choisis le chapitre du contrôle."); return }
    if (!date || date < ref) { setMsg("Choisis une date à venir."); return }
    setBusy(true)
    try {
      // Le chapitre entre dans le programme : chaque révision cochera l'étape du jour
      if (!chapters.some(c => c.subject === subject && c.name === name)) await addChapters([{ subject, name, level: "pasvu" }])
      await ajouterControle({ subject, name, date, ficheId })
      setChoix(""); setAutreMatiere(""); setAutreNom("")
      setMsg(`C'est noté\u202F: contrôle ${quand(date, ref)}. Ton plan est juste en dessous.`)
      onAdded()
    } catch { setMsg("L'enregistrement a échoué. Réessaie.") }
    setBusy(false)
  }

  const input = "min-h-12 w-full rounded-xl border-2 border-line bg-surface px-3.5 text-[15px] text-ink outline-none focus:border-ink"
  return (
    <form onSubmit={submit} className="ss-card space-y-5 p-5 sm:p-6" aria-labelledby="ajout-titre">
      <h2 id="ajout-titre" className="font-display text-xl font-bold tracking-[-0.02em] text-ink">Ajouter un contrôle</h2>

      <div>
        <label htmlFor="ctrl-chapitre" className="mb-1.5 block text-sm font-semibold text-ink">Sur quel chapitre&#8239;?</label>
        <select id="ctrl-chapitre" value={choix} onChange={e => setChoix(e.target.value)} className={cn(input, "appearance-auto")}>
          <option value="">Choisir…</option>
          {chapters.length > 0 && (
            <optgroup label="Dans mon programme">
              {chapters.map(c => <option key={c.id} value={`p:${c.id}`}>{c.subject} · {c.name}</option>)}
            </optgroup>
          )}
          {parMatiere.map(([m, fs]) => (
            <optgroup key={m} label={`Fiches${classe ? ` de ${niveauLabel(classe)}` : ""} · ${m}`}>
              {fs.map(f => <option key={f.id} value={`f:${f.id}`}>{f.titre}</option>)}
            </optgroup>
          ))}
          <option value="autre">Un autre chapitre…</option>
        </select>
      </div>

      {choix === "autre" && (
        <div className="grid gap-3 sm:grid-cols-[1fr_1.6fr]">
          <div>
            <label htmlFor="ctrl-matiere" className="mb-1.5 block text-sm font-semibold text-ink">Matière</label>
            <input id="ctrl-matiere" value={autreMatiere} onChange={e => setAutreMatiere(e.target.value)} maxLength={40} placeholder="Anglais" className={input} />
          </div>
          <div>
            <label htmlFor="ctrl-nom" className="mb-1.5 block text-sm font-semibold text-ink">Chapitre</label>
            <input id="ctrl-nom" value={autreNom} onChange={e => setAutreNom(e.target.value)} maxLength={80} placeholder="Le prétérit et le present perfect" className={input} />
          </div>
        </div>
      )}

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-ink">Quand&#8239;?</legend>
        <div className="flex flex-wrap items-center gap-2">
          {dates.map(([d, t]) => <button key={d} type="button" aria-pressed={date === d} onClick={() => setDate(d)} className={chip(date === d)}>{t}</button>)}
          <label className="sr-only" htmlFor="ctrl-date">Autre date</label>
          <input id="ctrl-date" type="date" min={ref} value={date} onChange={e => setDate(e.target.value)} className={cn(input, "w-auto min-w-[10.5rem]")} />
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="kz-cta inline-flex min-h-12 items-center gap-2 px-7 font-semibold disabled:opacity-60">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarCheck className="h-4 w-4" />} Préparer mon plan
        </button>
        {msg && <p className="text-sm font-semibold text-ink" role="status">{msg}</p>}
      </div>
    </form>
  )
}
