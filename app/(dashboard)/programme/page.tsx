"use client"

// « Mon programme » : les chapitres de l'élève, leur mémoire, et le plan du soir.
// Tout est calculé par lib/memoire.ts (courbe de l'oubli), sans IA.

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Loader2, Plus, Timer, Check, X, Settings2, Trash2, BookOpen, Library, Sparkles } from "lucide-react"
import { motion } from "framer-motion"
import {
  type Chapter, type Rating, retention, memState, planToday, projection, daysUntil, PROGRAMMES, STATE_LABEL, BLOCK,
} from "@/lib/memoire"
import { getProgramme, saveSettings, addChapters, reviewChapter, deleteChapter, type Level, type Programme } from "@/lib/programme"
import { TONE } from "@/components/memory-demo"
import { ChapterSeal } from "@/components/sceau"
import { PageHero, Em, GlowRing, InkBox, SectionTitle, GapToExam } from "@/components/app-motion"
import { isSealed } from "@/lib/memoire"
import { getPrefs, loadPrefs, savePrefs } from "@/lib/prefs"
import { listFiches, ficheIndex, NIVEAUX, isNiveau, niveauLabel, type FicheMeta, type Niveau } from "@/lib/fiches"

const card = "ss-card"
const cta = "kz-cta inline-flex min-h-12 items-center justify-center gap-2 px-7 text-base font-semibold disabled:opacity-60"
const chip = (on: boolean) => `kz-btn min-h-11 rounded-full border px-4 text-sm font-semibold ${on ? "border-transparent bg-[linear-gradient(135deg,#ff6a2e,#d42f0b)] text-[#fff] shadow-[0_10px_22px_-12px_rgba(212,47,11,.8)]" : "border-line-strong text-ink-2 hover:border-ink hover:text-ink"}`
const MINUTES = [25, 50, 75, 100]
const LEVELS: [Level, string][] = [["pasvu", "Pas vu"], ["moyen", "Moyen"], ["maitrise", "Maîtrisé"]]
const RATINGS: [Rating, string][] = [["dur", "Dur"], ["moyen", "Moyen"], ["facile", "Facile"]]

/** Une liste collée (sommaire, plan de cours…) → des noms de chapitres : une ligne = un chapitre.
 *  On retire puces et numéros (« - », « • », « 1. », « a) », « Chapitre 3 : »), les lignes vides et les doublons. */
function parseChapterList(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    const name = raw
      .replace(/^\s*(?:[-–—•*·▪●]+|\(?\d{1,3}[.)°-]|\(?[a-zA-Z][.)]|(?:chapitre|chap\.?|partie|thème|th\.?)\s*\d+\s*[:.\-–—)]?)\s*/i, "")
      .replace(/\s+/g, " ").trim().slice(0, 80)
    const key = name.toLowerCase()
    if (name.length < 2 || seen.has(key)) continue
    seen.add(key); out.push(name)
    if (out.length >= 100) break
  }
  return out
}

export default function ProgrammePage() {
  const [data, setData] = useState<Programme | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    getProgramme().then(setData).catch(() => setError("Impossible de charger ton programme. Réessaie dans un instant."))
  }, [])

  if (error) return <p role="alert" className="p-6 text-ink">{error}</p>
  if (!data) return <div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-2" aria-label="Chargement" /></div>
  if (!data.chapters.length || editing)
    return <Setup initial={data} onDone={d => { setData(d); setEditing(false) }} onCancel={data.chapters.length ? () => setEditing(false) : undefined} />
  return <Dashboard data={data} setData={setData} onEdit={() => setEditing(true)} />
}

// ── Mise en place ────────────────────────────────────────────────────────────
function Setup({ initial, onDone, onCancel }: { initial: Programme; onDone: (p: Programme) => void; onCancel?: () => void }) {
  const [examDate, setExamDate] = useState(initial.examDate ?? "")
  const [minutes, setMinutes] = useState(initial.dailyMinutes)
  const [subjects, setSubjects] = useState<string[]>([])
  const [levels, setLevels] = useState<Record<string, Level | "off">>({})
  const [custom, setCustom] = useState<{ subject: string; name: string; level: Level }[]>([])
  const [cs, setCs] = useState(""), [cn, setCn] = useState("")
  const [bulk, setBulk] = useState(false), [pasted, setPasted] = useState("")
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const existing = new Set(initial.chapters.map(c => `${c.subject}|${c.name}`))

  // Les chapitres proposés : ceux des fiches de sa classe (le programme officiel, chapitre par chapitre)
  const [niveau, setNiveau] = useState<Niveau>(() => { const n = getPrefs().niveau; return isNiveau(n) ? n : "terminale" })
  const [catalogue, setCatalogue] = useState<FicheMeta[] | null>(null)
  useEffect(() => { loadPrefs().then(p => { if (isNiveau(p.niveau)) setNiveau(p.niveau) }).catch(() => {}) }, [])
  useEffect(() => {
    let live = true
    setCatalogue(null)
    listFiches(niveau).then(f => live && setCatalogue(f)).catch(() => live && setCatalogue([]))
    return () => { live = false }
  }, [niveau])
  const programmes = useMemo(() => {
    const m = new Map<string, string[]>()
    for (const f of catalogue ?? []) m.set(f.matiere, [...(m.get(f.matiere) ?? []), f.titre])
    const list = [...m.entries()].map(([subject, chapters]) => ({ subject, chapters }))
    // En Terminale, les matières pas encore en fiches gardent la liste de chapitres d'origine
    if (niveau === "terminale") for (const p of PROGRAMMES) if (!m.has(p.subject)) list.push(p)
    return list
  }, [catalogue, niveau])
  const chooseNiveau = (n: Niveau) => {
    setNiveau(n); setSubjects([]); setLevels({})
    if (getPrefs().niveau !== n) savePrefs({ niveau: n }).catch(() => {})
  }

  const picked = programmes.filter(p => subjects.includes(p.subject)).flatMap(p =>
    p.chapters.filter(n => !existing.has(`${p.subject}|${n}`) && levels[`${p.subject}|${n}`] !== "off")
      .map(n => ({ subject: p.subject, name: n, level: (levels[`${p.subject}|${n}`] ?? "pasvu") as Level })))
  const total = picked.length + custom.length

  const submit = async () => {
    setSaving(true); setErr(null)
    try {
      await saveSettings(examDate || null, minutes)
      const added = total ? await addChapters([...picked, ...custom]) : []
      onDone({ examDate: examDate || null, dailyMinutes: minutes, chapters: [...initial.chapters, ...added] })
    } catch { setErr("L'enregistrement a échoué. Vérifie ta connexion et réessaie.") }
    setSaving(false)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6">
      <PageHero tone="red" kicker={onCancel ? "Mon programme" : "Première étape"} icon={BookOpen}
        title={onCancel ? <>Modifier <Em>mon programme</Em></> : <>Construis ton plan <Em>en deux minutes.</Em></>}
        sub="Ta date d'examen, ton temps par jour, tes chapitres. StudySeal s'occupe ensuite de te dire quoi revoir chaque soir." />

      <section className={`${card} space-y-5 p-5 sm:p-6`} aria-labelledby="s1">
        <h2 id="s1" className="font-display text-xl font-bold text-ink"><span className="ss-seal-text">1.</span> Ton examen et ton rythme</h2>
        <div>
          <label htmlFor="exam" className="block text-sm font-bold text-ink">Date de l'examen</label>
          <input id="exam" type="date" value={examDate} onChange={e => setExamDate(e.target.value)}
            className="mt-2 min-h-12 w-full rounded-xl border-2 border-line bg-[var(--paper)] px-3 text-ink sm:w-64" />
        </div>
        <fieldset>
          <legend className="text-sm font-bold text-ink">Temps par jour</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {MINUTES.map(m => <button key={m} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)} className={chip(minutes === m)}>{m} min</button>)}
          </div>
        </fieldset>
      </section>

      <section className={`${card} space-y-5 p-5 sm:p-6`} aria-labelledby="s2">
        <div>
          <h2 id="s2" className="font-display text-xl font-bold text-ink"><span className="ss-seal-text">2.</span> {`Tes matières (${niveauLabel(niveau)})`}</h2>
          <p className="mt-1 text-sm text-ink-2">Les chapitres du programme officiel. Pour chacun, dis où tu en es ; retire ceux qui ne te concernent pas.</p>
        </div>
        <div role="radiogroup" aria-label="Ta classe" className="grid w-full max-w-sm grid-cols-3 rounded-full border-2 border-line p-1">
          {NIVEAUX.map(n => (
            <button key={n.id} type="button" role="radio" aria-checked={niveau === n.id} onClick={() => chooseNiveau(n.id)}
              className={`min-h-10 rounded-full px-2 text-sm font-bold ${niveau === n.id ? "bg-ink text-[var(--paper)]" : "text-ink-2 hover:text-ink"}`}>{n.label}</button>
          ))}
        </div>
        {!catalogue && <Loader2 className="h-5 w-5 animate-spin text-ink-2" aria-label="Chargement des chapitres" />}
        <div className="flex flex-wrap gap-2">
          {programmes.map(p => {
            const on = subjects.includes(p.subject)
            return <button key={p.subject} type="button" aria-pressed={on} className={chip(on)}
              onClick={() => setSubjects(s => on ? s.filter(x => x !== p.subject) : [...s, p.subject])}>{p.subject}</button>
          })}
        </div>
        {programmes.filter(p => subjects.includes(p.subject)).map(p => (
          <div key={p.subject}>
            <h3 className="font-display text-lg font-bold text-ink">{p.subject}</h3>
            <ul className="mt-2 divide-y-2 divide-line rounded-2xl border-2 border-line">
              {p.chapters.map(n => {
                const k = `${p.subject}|${n}`, v = levels[k] ?? "pasvu", had = existing.has(k)
                return (
                  <li key={n} className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${v === "off" || had ? "opacity-55" : ""}`}>
                    <span className="min-w-0 flex-1 font-bold text-ink">{n}{had && <span className="ml-2 text-xs text-ink-2">déjà dans ton programme</span>}</span>
                    {!had && (
                      <div className="flex items-center gap-1" role="group" aria-label={`Où en es-tu sur ${n} ?`}>
                        {LEVELS.map(([l, t]) => (
                          <button key={l} type="button" aria-pressed={v === l} onClick={() => setLevels(s => ({ ...s, [k]: l }))}
                            className={`min-h-11 rounded-lg px-2.5 text-xs font-extrabold ${v === l ? "bg-ink text-[var(--paper)]" : "text-ink-2 hover:bg-muted"}`}>{t}</button>
                        ))}
                        <button type="button" onClick={() => setLevels(s => ({ ...s, [k]: v === "off" ? "pasvu" : "off" }))}
                          aria-label={v === "off" ? `Remettre ${n}` : `Retirer ${n}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-2 hover:bg-muted">
                          {v === "off" ? <Plus className="h-4 w-4" /> : <X className="h-4 w-4" />}
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </section>

      <section className={`${card} space-y-4 p-5 sm:p-6`} aria-labelledby="s3">
        <div>
          <h2 id="s3" className="font-display text-xl font-bold text-ink"><span className="ss-seal-text">3.</span> Tes propres chapitres</h2>
          <p className="mt-1 text-sm text-ink-2">Partiels, BTS, prépa, concours : ajoute ce que tu dois savoir. Le plus rapide : colle le sommaire de ton cours.</p>
        </div>
        <div className="inline-flex rounded-full border-2 border-line p-1" role="group" aria-label="Façon d'ajouter">
          {([[true, "Coller une liste"], [false, "Un par un"]] as const).map(([b, t]) => (
            <button key={t} type="button" aria-pressed={bulk === b} onClick={() => setBulk(b)}
              className={`min-h-10 rounded-full px-4 text-sm font-bold ${bulk === b ? "bg-ink text-[var(--paper)]" : "text-ink-2 hover:text-ink"}`}>{t}</button>
          ))}
        </div>
        {bulk ? (() => {
          const names = parseChapterList(pasted)
          const subject = cs.trim()
          const taken = new Set([...custom.map(c => `${c.subject}|${c.name}`.toLowerCase()), ...[...existing].map(k => k.toLowerCase())])
          const fresh = names.filter(n => !taken.has(`${subject}|${n}`.toLowerCase()))
          return (
            <form className="space-y-2" onSubmit={e => {
              e.preventDefault()
              if (!subject || !fresh.length) return
              setCustom(c => [...c, ...fresh.map(name => ({ subject, name, level: "pasvu" as Level }))]); setPasted("")
            }}>
              <label className="block text-sm font-bold text-ink" htmlFor="cs-bulk">Matière</label>
              <input id="cs-bulk" value={cs} onChange={e => setCs(e.target.value)} maxLength={40} placeholder="Ex. : Droit constitutionnel" className="min-h-12 w-full rounded-xl border-2 border-line bg-[var(--paper)] px-3 text-ink sm:w-80" />
              <label className="block pt-1 text-sm font-bold text-ink" htmlFor="cn-bulk">Tes chapitres, un par ligne</label>
              <textarea id="cn-bulk" value={pasted} onChange={e => setPasted(e.target.value)} rows={6} aria-describedby="cn-bulk-help"
                placeholder={"1. La Constitution de 1958\n2. Le Président de la République\n3. Le Parlement"}
                className="w-full rounded-xl border-2 border-line bg-[var(--paper)] px-3 py-2.5 text-ink" />
              <p id="cn-bulk-help" className="text-xs text-ink-2">Les numéros et les puces sont retirés tout seuls. Une matière à la fois.</p>
              <button type="submit" disabled={!subject || !fresh.length}
                className="kz-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-ink px-4 font-bold text-ink disabled:opacity-50">
                <Plus className="h-4 w-4" />{fresh.length ? `Ajouter ${fresh.length} chapitre${fresh.length > 1 ? "s" : ""}` : "Ajouter"}{subject && fresh.length ? ` en ${subject}` : ""}
              </button>
            </form>
          )
        })() : (
        <form className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]" onSubmit={e => {
          e.preventDefault()
          if (!cs.trim() || !cn.trim()) return
          setCustom(c => [...c, { subject: cs.trim(), name: cn.trim(), level: "pasvu" }]); setCn("")
        }}>
          <label className="sr-only" htmlFor="cs">Matière</label>
          <input id="cs" value={cs} onChange={e => setCs(e.target.value)} maxLength={40} placeholder="Matière" className="min-h-12 rounded-xl border-2 border-line bg-[var(--paper)] px-3 text-ink" />
          <label className="sr-only" htmlFor="cn">Chapitre</label>
          <input id="cn" value={cn} onChange={e => setCn(e.target.value)} maxLength={80} placeholder="Chapitre" className="min-h-12 rounded-xl border-2 border-line bg-[var(--paper)] px-3 text-ink" />
          <button type="submit" className="kz-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-ink px-4 font-bold text-ink"><Plus className="h-4 w-4" />Ajouter</button>
        </form>
        )}
        {!!custom.length && (
          <ul className="flex flex-wrap gap-2">
            {custom.map((c, i) => (
              <li key={i} className="inline-flex items-center gap-1 rounded-full bg-surface-2 py-1 pl-3 pr-1 text-sm font-bold text-ink">
                {c.subject} · {c.name}
                <button type="button" onClick={() => setCustom(x => x.filter((_, j) => j !== i))} aria-label={`Retirer ${c.name}`} className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-muted"><X className="h-3.5 w-3.5" /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {err && <p role="alert" className="font-bold text-ink">{err}</p>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button onClick={submit} disabled={saving || (!total && !initial.chapters.length)} className={cta}>
          {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : onCancel ? "Enregistrer" : `Créer mon plan · ${total} chapitre${total > 1 ? "s" : ""}`}
        </button>
        {onCancel && <button onClick={onCancel} className="min-h-12 px-4 font-bold text-ink-2 hover:text-ink">Annuler</button>}
      </div>
    </div>
  )
}

// ── Le programme au quotidien ────────────────────────────────────────────────
function Dashboard({ data, setData, onEdit }: { data: Programme; setData: (p: Programme) => void; onEdit: () => void }) {
  const [now, setNow] = useState(() => Date.now())
  const [rating, setRating] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [fichesIdx, setFichesIdx] = useState<Map<string, string>>(new Map())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(id) }, [])
  useEffect(() => { ficheIndex(getPrefs().niveau).then(setFichesIdx).catch(() => {}) }, [])

  const { chapters, examDate, dailyMinutes } = data
  const plan = planToday(chapters, dailyMinutes, examDate, now)
  const proj = useMemo(() => projection(chapters, dailyMinutes, examDate, now), [chapters, dailyMinutes, examDate, now])
  const left = daysUntil(examDate, now)
  const avg = Math.round(chapters.reduce((n, c) => n + retention(c, now), 0) / chapters.length * 100)
  const sealed = chapters.filter(c => isSealed(c, now)).length
  const bySubject = useMemo(() => {
    const m = new Map<string, Chapter[]>()
    for (const c of chapters) m.set(c.subject, [...(m.get(c.subject) ?? []), c])
    return [...m.entries()]
  }, [chapters])

  const rate = async (c: Chapter, r: Rating) => {
    setBusy(true)
    try {
      const u = await reviewChapter(c, r)
      setData({ ...data, chapters: chapters.map(x => x.id === c.id ? u : x) })
      const d = Math.max(1, Math.round(-u.stability * Math.log(0.8)))
      setMsg(isSealed(u) && !isSealed(c) ? `Sceau posé sur ${c.name} : il tient plus d'une semaine sans rappel.` : `${c.name} : prochain rappel dans ${d} jour${d > 1 ? "s" : ""}.`)
      setRating(null)
    } catch { setMsg("L'enregistrement a échoué. Réessaie.") }
    setBusy(false)
  }
  const remove = async (c: Chapter) => {
    if (!confirm(`Retirer « ${c.name} » de ton programme ?`)) return
    try { await deleteChapter(c.id); setData({ ...data, chapters: chapters.filter(x => x.id !== c.id) }) } catch { setMsg("La suppression a échoué.") }
  }

  const RatingRow = ({ c }: { c: Chapter }) => (
    <div className="mt-3 rounded-xl bg-surface-2 p-3">
      <p className="text-sm font-bold text-ink">C'était comment ?</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {RATINGS.map(([r, t]) => <button key={r} disabled={busy} onClick={() => rate(c, r)} className="kz-btn min-h-11 rounded-xl border-2 border-line bg-surface text-sm font-extrabold text-ink hover:border-ink">{t}</button>)}
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <PageHero kicker="Mon programme" icon={BookOpen}
        title={<>Ta mémoire, <Em>chapitre par chapitre.</Em></>}
        sub={<>{chapters.length} chapitres · {dailyMinutes} min par jour{left != null && left > 0 ? ` · examen dans ${left} jours` : ""}. La courbe de l'oubli décide de l'ordre, tu n'as plus qu'à suivre.</>}
        stats={[
          { value: avg, suffix: " %", label: "mémoire aujourd'hui" },
          { value: sealed, suffix: ` / ${chapters.length}`, label: "chapitres scellés" },
          { value: plan.length * BLOCK, suffix: " min", label: "au programme ce soir" },
        ]}
        actions={<>
          {plan[0] && <Link href={`/focus?chapitre=${plan[0].id}`} className="ss-btn ss-btn-white ss-shine"><Timer className="h-4 w-4" aria-hidden />Commencer : {plan[0].name}</Link>}
          <Link href="/interro" className="ss-btn text-[#fff] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,.35)] hover:shadow-[inset_0_0_0_1.5px_#fff]"><Sparkles className="h-4 w-4" aria-hidden />Interro du soir</Link>
          <button onClick={onEdit} className="ss-btn text-[#fff] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,.35)] hover:shadow-[inset_0_0_0_1.5px_#fff]"><Settings2 className="h-4 w-4" aria-hidden />Modifier</button>
        </>}>
        <InkBox className="text-center">
          {proj ? <GlowRing pct={proj.readyPct} label="prêt le jour J, si tu suis le plan" /> : <GlowRing pct={0} label="date d'examen ?" />}
          {proj ? (
            <>
              <GapToExam today={avg} ready={proj.readyPct} className="mt-5" />
              {proj.readyPct < 80 && (
                <p className="mt-3 text-left text-sm text-[rgba(255,255,255,.78)]">Ajoute du temps par jour pour monter ce chiffre. <button onClick={onEdit} className="font-bold text-[#ffd400] underline underline-offset-2">Régler</button></p>
              )}
            </>
          ) : (
            <p className="mx-auto mt-4 max-w-[17rem] text-sm text-[rgba(255,255,255,.78)]">
              Ajoute la date de ton examen pour voir où tu en seras. <button onClick={onEdit} className="font-bold text-[#ffd400] underline underline-offset-2">Ajouter</button>
            </p>
          )}
        </InkBox>
      </PageHero>

      <section className={`${card} p-5 sm:p-7`} aria-labelledby="ce-soir">
        <SectionTitle kicker="Le plan du soir" id="ce-soir" title={<>Aujourd'hui · <span className="ss-seal-text">{plan.length * BLOCK} min</span></>} className="mb-0" />
        {msg && <p className="mt-2 text-sm font-bold text-brand" aria-live="polite">{msg}</p>}
        {plan.length ? (
          <ol className="mt-4 space-y-3">
            {plan.map((c, i) => {
              const st = memState(c, now)
              return (
                <motion.li key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}
                  className={`rounded-2xl border p-4 transition-colors ${i === 0 ? "border-transparent [background:linear-gradient(var(--surface),var(--surface))_padding-box,linear-gradient(135deg,#ffb02e,#e0380d)_border-box] border-2" : "border-line hover:border-line-strong"}`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="relative"><ChapterSeal name={c.name} sealed={isSealed(c, now)} size={42} /><span className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[linear-gradient(135deg,#ff8a2a,#d42f0b)] text-[11px] font-bold text-[#fff]">{i + 1}</span></span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-ink-2">{c.subject} · {BLOCK} min
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold sm:hidden ${TONE[st].chip}`}>{STATE_LABEL[st]}</span>
                      </p>
                      <p className="font-bold text-ink">{c.name}</p>
                      {fichesIdx.get(`${c.subject}|${c.name}`) && (
                        <Link href={`/fiches/${fichesIdx.get(`${c.subject}|${c.name}`)}`} className="mt-1 inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">
                          <Library className="h-3.5 w-3.5" aria-hidden />Lire la fiche
                        </Link>
                      )}
                    </div>
                    <span className={`hidden rounded-full px-2.5 py-1 text-xs font-extrabold sm:inline ${TONE[st].chip}`}>{STATE_LABEL[st]}</span>
                    <div className="flex w-full gap-2 sm:w-auto">
                      <button onClick={() => setRating(rating === c.id ? null : c.id)} aria-expanded={rating === c.id}
                        className="ss-btn ss-btn-ghost flex-1 whitespace-nowrap px-4 text-sm sm:flex-none"><Check className="h-4 w-4" />Déjà revu</button>
                      <Link href={`/focus?chapitre=${c.id}`} className={`flex-1 whitespace-nowrap px-4 text-sm sm:flex-none ${i === 0 ? "kz-cta inline-flex min-h-11 items-center justify-center gap-2 font-semibold" : "ss-btn ss-btn-ink"}`}><Timer className="h-4 w-4" />Réviser<span className="hidden sm:inline">&nbsp;{BLOCK}&nbsp;min</span></Link>
                    </div>
                  </div>
                  {rating === c.id && <RatingRow c={c} />}
                </motion.li>
              )
            })}
          </ol>
        ) : <p className="mt-3 text-ink-2">Rien d'urgent aujourd'hui : tout ton programme est solide. Profites-en.</p>}
      </section>

      <section aria-labelledby="carte" className="space-y-4">
        <div>
          <SectionTitle kicker="Vue d'ensemble" id="carte" title="La carte de ta mémoire" className="mb-0" />
          <p className="mt-1 max-w-3xl text-sm text-ink-2">Pleine, l'encre tient. Pâle, elle s'efface. Un chapitre qui tient plus d'une semaine sans rappel reçoit ton sceau. Tu as revu un chapitre en dehors du plan&nbsp;? Touche-le pour le noter.</p>
        </div>
        {bySubject.map(([s, list], si) => (
          <motion.div key={s} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ type: "spring", bounce: 0, duration: 0.45 }} className={`${card} p-4 sm:p-5`}>
            <h3 className="font-display text-lg font-bold text-ink">{s}</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map(c => {
                const r = retention(c, now), st = memState(c, now)
                return (
                  <li key={c.id} className="ss-lift rounded-2xl border border-line bg-[var(--paper)] p-3">
                    <div className="flex items-start gap-2.5">
                      <ChapterSeal name={c.name} sealed={isSealed(c, now)} size={34} className="mt-1" />
                      <button onClick={() => setRating(rating === `m-${c.id}` ? null : `m-${c.id}`)} aria-expanded={rating === `m-${c.id}`}
                        aria-label={`${c.name} : ${STATE_LABEL[st]}${st === "nouveau" ? "" : `, ${Math.round(r * 100)} % retenu`}. Noter une révision`}
                        className="min-h-11 min-w-0 flex-1 text-left">
                        <span className="flex justify-between gap-2"><b className="truncate text-ink">{c.name}</b><span className="whitespace-nowrap text-xs font-bold tabular-nums text-ink-2">{st === "nouveau" ? "—" : `${Math.round(r * 100)} %`}</span></span>
                        <span className="mt-2 block h-2 overflow-hidden rounded-full bg-muted"><span className={`block h-full rounded-full ${TONE[st].bar}`} style={{ width: `${st === "nouveau" ? 0 : Math.max(4, r * 100)}%` }} /></span>
                      </button>
                      <button onClick={() => remove(c)} aria-label={`Retirer ${c.name}`} className="inline-flex h-11 w-9 flex-shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-muted"><Trash2 className="h-4 w-4" /></button>
                    </div>
                    {rating === `m-${c.id}` && <RatingRow c={c} />}
                  </li>
                )
              })}
            </ul>
          </motion.div>
        ))}
      </section>
    </div>
  )
}
