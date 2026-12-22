"use client"

// Simulateur d'oral : l'oral de français (Première) et le Grand oral (Terminale), aux durées officielles.
//   · Oral de français : 30 min de préparation, puis 12 min (lecture, explication linéaire, grammaire)
//     et 8 min (œuvre choisie et entretien).
//   · Grand oral (depuis la session 2027) : 20 min de préparation, puis 10 min de présentation et 10 min d'échange.
// L'élève peut s'enregistrer : le son reste dans le navigateur (rien n'est envoyé) et peut être téléchargé.
// Chaque texte (ou question) est un chapitre du programme : il revient en révision espacée.

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { ArrowRight, Check, Dices, Download, Loader2, Mic, MicOff, Plus, RotateCcw, Shuffle, Square } from "lucide-react"
import { getProgramme, addChapters, reviewChapter } from "@/lib/programme"
import { retention, memState, STATE_LABEL, type Chapter, type Rating } from "@/lib/memoire"
import { usePrefs } from "@/lib/prefs"
import { playEndSound } from "@/lib/end-sounds"
import { dejaCompte, joursAvantRappel, dansJours, PAUSE_MIN } from "@/lib/rappel"
import { PageHero, Em } from "@/components/app-motion"
import { TONE } from "@/components/memory-demo"
import { cn, fr } from "@/lib/utils"

type Mode = "fr" | "go"
type Part = { titre: string; minutes: number; reperes: string[]; questions?: string[] }
type Epreuve = { nom: string; classe: string; subject: string; prep: number; parts: Part[]; preparer: string[]; bilan: string[]; sujet: string; sujets: string; placeholder: string }

const EPREUVES: Record<Mode, Epreuve> = {
  fr: {
    nom: "Oral de français", classe: "Première", subject: "Oral de français", prep: 30,
    sujet: "texte", sujets: "Mes textes", placeholder: "Texte 4 · Rimbaud, « Ma bohème »",
    parts: [
      { titre: "Le texte : lecture, explication, grammaire", minutes: 12, reperes: [
        "Situe le texte, puis annonce ton projet de lecture",
        "Lis le texte à voix haute, de façon expressive",
        "Explique-le mouvement par mouvement, en citant les mots",
        "Conclus, puis réponds à la question de grammaire",
      ] },
      { titre: "L'œuvre choisie et l'entretien", minutes: 8, reperes: [
        "Présente brièvement l'œuvre que tu as choisie",
        "Dis pourquoi tu l'as choisie, avec des exemples précis",
        "Échange avec l'examinateur",
      ], questions: [
        "Pourquoi avez-vous choisi cette œuvre ?",
        "Quel passage vous a le plus marqué, et pourquoi ?",
        "Quel personnage, ou quel poème, retenez-vous ?",
        "Quel lien faites-vous avec le parcours étudié en classe ?",
        "Conseilleriez-vous cette œuvre à quelqu'un de votre âge ?",
        "Qu'est-ce qui vous a surpris, ou résisté, à la lecture ?",
        "Pouvez-vous la rapprocher d'un autre texte que vous avez lu ?",
      ] },
    ],
    preparer: [
      "Lis le texte deux fois, crayon en main",
      "Repère ses mouvements (les grandes étapes)",
      "Formule ton projet de lecture en une phrase",
      "Note les procédés et leur effet, ligne par ligne",
      "Prépare la question de grammaire",
      "Rédige seulement ton introduction et ta conclusion",
    ],
    bilan: [
      "J'ai situé le texte et annoncé un projet de lecture",
      "J'ai lu de façon expressive, sans buter",
      "J'ai suivi le texte dans l'ordre, en citant les mots",
      "J'ai expliqué l'effet des procédés, pas seulement leur nom",
      "J'ai répondu à la question de grammaire",
      "J'ai parlé de mon œuvre avec des exemples précis",
      "J'ai parlé lentement, en levant les yeux de mes notes",
    ],
  },
  go: {
    nom: "Grand oral", classe: "Terminale", subject: "Grand oral", prep: 20,
    sujet: "question", sujets: "Mes deux questions", placeholder: "Le nucléaire est-il une énergie d'avenir ?",
    parts: [
      { titre: "La présentation de ta question", minutes: 10, reperes: [
        "Une accroche, puis ta question",
        "Annonce ton plan",
        "Développe en deux ou trois parties, avec des exemples",
        "Conclus en répondant clairement à ta question",
      ] },
      { titre: "L'échange avec le jury", minutes: 10, reperes: [
        "Le jury te fait préciser et approfondir ta pensée",
        "Il peut t'interroger sur le programme de tes spécialités",
      ], questions: [
        "Pourquoi avez-vous choisi cette question ?",
        "Pouvez-vous définir précisément le mot clé de votre question ?",
        "Quel exemple n'avez-vous pas eu le temps de développer ?",
        "Quelle objection pourrait-on faire à votre réponse ?",
        "Quel autre chapitre de votre spécialité touche à ce sujet ?",
        "Si vous deviez nuancer votre conclusion, que diriez-vous ?",
        "D'où viennent vos chiffres, et comment les avez-vous vérifiés ?",
      ] },
    ],
    preparer: [
      "Relis ta question et souligne le mot clé",
      "Écris ton accroche et ta problématique",
      "Note ton plan, avec un exemple précis par partie",
      "Prépare un support si tu veux (il n'est pas noté)",
      "Prépare une conclusion qui répond nettement",
      "Anticipe deux questions du jury",
    ],
    bilan: [
      "Ma question était posée clairement dès le début",
      "Mon plan était annoncé, puis suivi",
      "J'ai parlé sans lire mes notes",
      "J'ai donné des exemples précis",
      "J'ai tenu à peu près 10 minutes",
      "Face au jury, j'ai raisonné au lieu de réciter",
      "J'ai gardé une voix posée et regardé le jury",
    ],
  },
}

const RATINGS: [Rating, string][] = [["dur", "Difficile"], ["moyen", "Correct"], ["facile", "Solide"]]
type Stage = "choix" | "prep" | "passage" | "bilan"
type Audio = { url: string; type: string } | null

const mmss = (s: number) => { const a = Math.abs(Math.round(s)); return `${s < 0 ? "+" : ""}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}` }
const duree = (s: number) => { const m = Math.floor(s / 60), r = Math.round(s % 60); return m ? `${m} min${r ? ` ${String(r).padStart(2, "0")} s` : ""}` : `${r} s` }

function pickMime() {
  if (typeof MediaRecorder === "undefined") return ""
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find(t => MediaRecorder.isTypeSupported?.(t)) ?? ""
}

export default function OralPage() {
  const { prefs } = usePrefs()
  const [mode, setMode] = useState<Mode>("fr")
  const [chapters, setChapters] = useState<Chapter[] | null>(null)
  const [error, setError] = useState(false)
  const [sujet, setSujet] = useState<Chapter | null>(null)
  const [withPrep, setWithPrep] = useState(true)
  const [withMic, setWithMic] = useState(true)
  const [stage, setStage] = useState<Stage>("choix")
  const [durees, setDurees] = useState<number[]>([])
  const [audio, setAudio] = useState<Audio>(null)
  const [micState, setMicState] = useState<"off" | "on" | "refuse" | "indispo">("off")
  const recRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const ep = EPREUVES[mode]

  useEffect(() => { getProgramme().then(p => setChapters(p?.chapters ?? [])).catch(() => setError(true)) }, [])
  // Le niveau peut arriver après le premier rendu (préférences lues en base)
  const modeTouched = useRef(false)
  useEffect(() => { if (!modeTouched.current && prefs.niveau) setMode(prefs.niveau === "terminale" ? "go" : "fr") }, [prefs.niveau])

  // Écran allumé pendant la préparation et le passage
  const running = stage === "prep" || stage === "passage"
  useEffect(() => {
    if (!running || !("wakeLock" in navigator)) return
    let lock: { release: () => Promise<void> } | null = null, alive = true
    const get = async () => { try { lock = await (navigator as any).wakeLock.request("screen") } catch {} }
    get()
    const onVis = () => { if (!document.hidden && alive) get() }
    document.addEventListener("visibilitychange", onVis)
    return () => { alive = false; document.removeEventListener("visibilitychange", onVis); lock?.release().catch(() => {}) }
  }, [running])
  // Prévenir avant de quitter : l'oral en cours ou l'enregistrement non téléchargé seraient perdus
  useEffect(() => {
    if (!running && !audio) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = "" }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [running, audio])
  // Ménage : micro coupé et son libéré en quittant la page
  useEffect(() => () => { streamRef.current?.getTracks().forEach(t => t.stop()) }, [])
  useEffect(() => () => { if (audio) URL.revokeObjectURL(audio.url) }, [audio])

  const startRecording = async () => {
    if (!withMic) { setMicState("off"); return }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setMicState("indispo"); return }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      streamRef.current = stream
      const mime = pickMime()
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      const chunks: Blob[] = []
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
      rec.onstop = () => {
        const type = rec.mimeType || mime || "audio/webm"
        if (chunks.length) setAudio({ url: URL.createObjectURL(new Blob(chunks, { type })), type })
        stream.getTracks().forEach(t => t.stop())
        streamRef.current = null
      }
      rec.start(1000)
      recRef.current = rec
      setMicState("on")
    } catch { setMicState("refuse") }
  }
  const stopRecording = () => { if (recRef.current && recRef.current.state !== "inactive") recRef.current.stop(); recRef.current = null }

  const go = (s: Chapter | null) => {
    setSujet(s); setDurees([])
    if (audio) { URL.revokeObjectURL(audio.url); setAudio(null) }
    setStage(withPrep ? "prep" : "passage")
    if (!withPrep) startRecording()
    window.scrollTo({ top: 0 })
  }
  const beginPassage = () => { setStage("passage"); startRecording(); window.scrollTo({ top: 0 }) }
  const finish = (d: number[]) => { stopRecording(); setDurees(d); setStage("bilan"); window.scrollTo({ top: 0 }) }
  const abandon = () => {
    if (!confirm("Arrêter cet oral ? Le chrono et l'enregistrement en cours seront perdus.")) return
    recRef.current && (recRef.current.onstop = () => { streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null })
    stopRecording(); setStage("choix")
  }

  if (error) return <p role="alert" className="p-6 text-ink">Impossible de charger tes textes. Vérifie ta connexion et réessaie.</p>
  if (!chapters) return <div className="flex justify-center p-16"><Loader2 className="h-6 w-6 animate-spin text-ink-2" aria-label="Chargement" /></div>

  if (stage === "prep") return <Chrono key="prep" ep={ep} sujet={sujet} kind="prep" onNext={() => beginPassage()} onStop={abandon} micState={micState} />
  if (stage === "passage") return <Chrono key="passage" ep={ep} sujet={sujet} kind="passage" onNext={() => {}} onFinish={finish} onStop={abandon} micState={micState} />
  if (stage === "bilan") return (
    <Bilan ep={ep} sujet={sujet} durees={durees} audio={audio} micState={micState}
      onUpdated={u => setChapters(cs => cs?.map(c => c.id === u.id ? u : c) ?? cs)}
      again={() => go(sujet)} back={() => { if (audio) { URL.revokeObjectURL(audio.url); setAudio(null) } setStage("choix") }} />
  )

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHero kicker="Oraux" icon={Mic}
        title={<>Ton oral, <Em>comme le jour J.</Em></>}
        sub="Les durées officielles, le chrono, les questions qu'on te posera, et ta voix à réécouter. L'enregistrement reste sur ton appareil." />

      <div role="radiogroup" aria-label="Épreuve" className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(EPREUVES) as Mode[]).map(m => {
          const e = EPREUVES[m], on = mode === m
          return (
            <button key={m} type="button" role="radio" aria-checked={on} onClick={() => { modeTouched.current = true; setMode(m) }}
              className={cn("ss-lift rounded-[1.5rem] border-2 p-5 text-left", on ? "border-transparent [background:linear-gradient(var(--surface),var(--surface))_padding-box,linear-gradient(135deg,#ffb02e,#e0380d)_border-box] shadow-[var(--shadow)]" : "border-line bg-surface hover:border-line-strong")}>
              <span className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-ink-2">{e.classe}</span>
                <span aria-hidden className={cn("flex h-6 w-6 items-center justify-center rounded-full border-2", on ? "border-transparent bg-[var(--seal)] text-[#fff]" : "border-line-strong")}>{on && <Check className="h-3.5 w-3.5" />}</span>
              </span>
              <span className="mt-1 block font-display text-xl font-bold tracking-[-0.02em] text-ink">{e.nom}</span>
              <span className="mt-1 block text-sm text-ink-2">{e.prep} min de préparation, puis {e.parts.map(p => `${p.minutes} min`).join(" + ")}</span>
            </button>
          )
        })}
      </div>

      <Sujets key={mode} ep={ep} chapters={chapters} setChapters={setChapters} onGo={go} />

      <section aria-labelledby="options" className="ss-card p-5 sm:p-6">
        <h2 id="options" className="font-display text-lg font-bold text-ink">Réglages</h2>
        <div className="mt-3 space-y-2">
          <Toggle on={withPrep} set={setWithPrep} label={`Avec les ${ep.prep} minutes de préparation`} hint="Décoche pour t'entraîner seulement à parler." />
          <Toggle on={withMic} set={setWithMic} label="M'enregistrer pour me réécouter" hint="Le son reste dans ton navigateur : rien n'est envoyé. Tu pourras le télécharger." />
        </div>
      </section>
    </div>
  )
}

function Toggle({ on, set, label, hint }: { on: boolean; set: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-[var(--paper)]">
      <input type="checkbox" checked={on} onChange={e => set(e.target.checked)} className="mt-1 h-5 w-5 flex-shrink-0 accent-[var(--seal)]" />
      <span><span className="block font-semibold text-ink">{label}</span><span className="block text-sm text-ink-2">{hint}</span></span>
    </label>
  )
}

/** La liste des textes (français) ou des questions (Grand oral), avec leur mémoire */
function Sujets({ ep, chapters, setChapters, onGo }: { ep: Epreuve; chapters: Chapter[]; setChapters: (f: (c: Chapter[] | null) => Chapter[] | null) => void; onGo: (c: Chapter | null) => void }) {
  const [nom, setNom] = useState("")
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const list = useMemo(() => chapters.filter(c => c.subject === ep.subject)
    .sort((a, b) => (a.last_reviewed ? retention(a) : -1) - (b.last_reviewed ? retention(b) : -1)), [chapters, ep.subject])

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const n = nom.trim()
    if (!n) return
    if (list.some(c => c.name.toLowerCase() === n.toLowerCase())) { setMsg("Il est déjà dans ta liste."); return }
    setBusy(true); setMsg(null)
    try {
      const [c] = await addChapters([{ subject: ep.subject, name: n, level: "pasvu" }])
      setChapters(cs => cs ? [...cs, c] : cs); setNom("")
    } catch { setMsg("L'ajout a échoué. Réessaie.") }
    setBusy(false)
  }
  const tirer = () => onGo(list[Math.floor(Math.random() * list.length)])

  return (
    <section aria-labelledby="sujets" className="ss-card p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="sujets" className="font-display text-xl font-bold tracking-[-0.02em] text-ink">{ep.sujets}</h2>
          <p className="mt-0.5 text-sm text-ink-2">
            {ep.subject === "Grand oral"
              ? "Le jury choisit l'une de tes deux questions. Chacune revient en révision quand elle s'efface."
              : "Chaque texte de ta liste revient en révision quand il s'efface. Les plus fragiles sont en haut."}
          </p>
        </div>
        {list.length > 1 && (
          <button type="button" onClick={tirer} className="kz-cta inline-flex min-h-12 items-center gap-2 px-6 font-semibold">
            <Dices className="h-4 w-4" /> Tirer au sort {ep.subject === "Grand oral" ? "comme le jury" : "un texte"}
          </button>
        )}
      </div>

      {list.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {list.map(c => {
            const st = memState(c), r = retention(c)
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-[var(--paper)] p-3 sm:flex-nowrap">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug text-ink">{fr(c.name)}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="block h-1.5 w-24 overflow-hidden rounded-full bg-muted"><span className={cn("block h-full rounded-full", TONE[st].bar)} style={{ width: `${st === "nouveau" ? 0 : Math.max(4, r * 100)}%` }} /></span>
                    <span className="text-xs font-semibold text-ink-2">{STATE_LABEL[st]}{st !== "nouveau" ? ` · ${Math.round(r * 100)} %` : ""}</span>
                  </div>
                </div>
                <button type="button" onClick={() => onGo(c)} className="ss-btn ss-btn-ink !min-h-11 w-full text-sm sm:w-auto">S&apos;entraîner <ArrowRight className="ss-arrow h-3.5 w-3.5" /></button>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-4 rounded-2xl border border-dashed border-line-strong p-4 text-sm text-ink-2">
          {ep.subject === "Grand oral" ? "Ajoute tes deux questions : tu pourras t'entraîner sur chacune, ou laisser le hasard choisir." : "Ajoute les textes de ton descriptif, un par un : tu t'entraîneras dessus et ils reviendront au bon moment."}
        </p>
      )}

      <form onSubmit={add} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="sujet-nom" className="sr-only">Ajouter {ep.subject === "Grand oral" ? "une question" : "un texte"}</label>
        <input id="sujet-nom" value={nom} onChange={e => setNom(e.target.value)} maxLength={80} placeholder={ep.placeholder}
          className="min-h-12 min-w-0 flex-1 rounded-xl border-2 border-line bg-surface px-3.5 text-[15px] text-ink outline-none placeholder:text-ink-2 focus:border-ink" />
        <button type="submit" disabled={busy || !nom.trim()} className="ss-btn ss-btn-ghost min-h-12 disabled:opacity-50">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Ajouter {ep.subject === "Grand oral" ? "la question" : "le texte"}
        </button>
      </form>
      {msg && <p className="mt-2 text-sm font-semibold text-ink" role="status">{msg}</p>}
      <button type="button" onClick={() => onGo(null)} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">
        S&apos;entraîner sans choisir de {ep.sujet}
      </button>
    </section>
  )
}

/** Le chrono plein écran : la préparation, puis les deux parties du passage */
function Chrono({ ep, sujet, kind, onNext, onFinish, onStop, micState }: {
  ep: Epreuve; sujet: Chapter | null; kind: "prep" | "passage"; onNext: () => void; onFinish?: (d: number[]) => void; onStop: () => void; micState: string
}) {
  const reduce = useReducedMotion()
  const { prefs } = usePrefs()
  const [part, setPart] = useState(0)
  const [t0, setT0] = useState(() => Date.now())
  const [now, setNow] = useState(() => Date.now())
  const [faits, setFaits] = useState<number[]>([])
  const [checks, setChecks] = useState<boolean[]>(() => ep.preparer.map(() => false))
  const [qi, setQi] = useState(0)
  const ordre = useMemo(() => (ep.parts[part]?.questions ?? []).map((_, i) => i).sort(() => Math.random() - 0.5), [ep, part])
  const sonne = useRef(false)
  const [annonce, setAnnonce] = useState("")

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(id) }, [])
  const total = (kind === "prep" ? ep.prep : ep.parts[part].minutes) * 60
  const ecoule = (now - t0) / 1000
  const reste = total - ecoule
  const depasse = reste < 0

  // Un son doux quand le temps est écoulé, une seule fois par étape
  useEffect(() => {
    if (!depasse || sonne.current) return
    sonne.current = true
    playEndSound(prefs.timer.sound === "aucun" ? "aucun" : "doux", Math.min(0.5, prefs.timer.volume))
    try { navigator.vibrate?.(200) } catch {}
    setAnnonce(kind === "prep" ? "Temps de préparation écoulé." : "Temps écoulé pour cette partie.")
  }, [depasse, kind, prefs.timer.sound, prefs.timer.volume])

  const suivant = useCallback(() => {
    if (kind === "prep") return onNext()
    const d = [...faits, Math.round(ecoule)]
    if (part < ep.parts.length - 1) {
      setFaits(d); setPart(p => p + 1); setT0(Date.now()); setNow(Date.now()); sonne.current = false; setQi(0)
      setAnnonce(`Partie ${part + 2} : ${ep.parts[part + 1].titre}.`)
    } else onFinish?.(d)
  }, [kind, onNext, faits, ecoule, part, ep, onFinish])

  const p = kind === "passage" ? ep.parts[part] : null
  const pct = Math.min(1, Math.max(0, ecoule / total))
  const r = 46, c = 2 * Math.PI * r
  const qs = p?.questions

  return (
    <div className="mx-auto max-w-3xl">
      <section aria-labelledby="chrono-titre" className="ss-dark ss-dark-bg relative isolate overflow-hidden rounded-[2rem] p-5 shadow-[0_30px_70px_-42px_rgba(0,0,0,.9)] sm:p-8">
        <div aria-hidden className="land-grain pointer-events-none absolute inset-0 -z-10" />
        <p className="sr-only" aria-live="polite">{annonce}</p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="ss-pill">{ep.nom}</span>
          {kind === "passage" && (
            micState === "on"
              ? <span className="ss-pill"><span aria-hidden className={cn("h-2 w-2 rounded-full bg-[#ff4d1f]", !reduce && "animate-pulse")} />Enregistrement</span>
              : <span className="ss-pill"><MicOff className="h-3.5 w-3.5" aria-hidden />{micState === "refuse" ? "Micro refusé : sans enregistrement" : micState === "indispo" ? "Enregistrement indisponible ici" : "Sans enregistrement"}</span>
          )}
        </div>

        <p className="mt-5 text-[12px] font-bold uppercase tracking-[0.14em] text-[rgba(255,255,255,.6)]">
          {kind === "prep" ? "Préparation" : `Partie ${part + 1} sur ${ep.parts.length}`}
        </p>
        <h1 id="chrono-titre" className="mt-1 font-display text-[clamp(1.6rem,4vw,2.3rem)] font-bold leading-tight tracking-[-0.03em] text-[#fff]">
          {kind === "prep" ? "Prépare ton oral" : p!.titre}
        </h1>
        {sujet && <p className="mt-2 text-[15px] text-[rgba(255,255,255,.82)]">{ep.sujet === "question" ? "Ta question" : "Ton texte"}&#8239;: <b className="text-[#fff]">{fr(sujet.name)}</b></p>}

        {kind === "passage" && (
          <div className="mt-5 flex gap-1.5" aria-hidden>
            {ep.parts.map((x, i) => (
              <div key={i} className="h-1.5 overflow-hidden rounded-full bg-[rgba(255,255,255,.12)]" style={{ flex: x.minutes }}>
                <div className="h-full rounded-full bg-[linear-gradient(90deg,#ffd400,#ff6a2e)]" style={{ width: `${i < part ? 100 : i === part ? pct * 100 : 0}%` }} />
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="relative mx-auto h-48 w-48 sm:h-52 sm:w-52">
            <svg viewBox="0 0 100 100" aria-hidden className="h-full w-full -rotate-90">
              <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.09)" strokeWidth="6" />
              <circle cx="50" cy="50" r={r} fill="none" stroke={depasse ? "#ff4d1f" : "url(#oral-g)"} strokeWidth="6" strokeLinecap="round"
                strokeDasharray={c} strokeDashoffset={depasse ? 0 : c * (1 - pct)} style={{ transition: reduce ? undefined : "stroke-dashoffset .25s linear" }} />
              <defs><linearGradient id="oral-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe14d" /><stop offset=".5" stopColor="#ff9f1c" /><stop offset="1" stopColor="#ff4d1f" /></linearGradient></defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span role="timer" aria-label={depasse ? `Dépassement : ${duree(-reste)}` : `Reste ${duree(reste)}`}
                className={cn("font-display text-[3rem] font-bold tabular-nums leading-none tracking-[-0.04em]", depasse ? "text-[#ff8a6a]" : "text-[#fff]")}>
                {mmss(depasse ? reste : Math.ceil(reste))}
              </span>
              <span className="mt-2 max-w-[8.5rem] text-[12px] font-semibold leading-tight text-[rgba(255,255,255,.7)]">
                {depasse ? (kind === "prep" ? "C'est l'heure : passe à l'oral" : "Le jury te couperait ici") : `sur ${total / 60} min`}
              </span>
            </div>
          </div>

          <div className="min-w-0">
            {kind === "prep" ? (
              <fieldset>
                <legend className="text-sm font-bold text-[#fff]">Pendant la préparation</legend>
                <ul className="mt-2 space-y-1">
                  {ep.preparer.map((x, i) => (
                    <li key={i}>
                      <label className="flex min-h-10 cursor-pointer items-start gap-2.5 rounded-lg p-1.5 hover:bg-[rgba(255,255,255,.06)]">
                        <input type="checkbox" checked={checks[i]} onChange={e => setChecks(cs => cs.map((v, j) => j === i ? e.target.checked : v))} className="mt-0.5 h-5 w-5 flex-shrink-0 accent-[#ff6a2e]" />
                        <span className={cn("text-[15px] leading-snug", checks[i] ? "text-[rgba(255,255,255,.55)] line-through" : "text-[rgba(255,255,255,.9)]")}>{x}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            ) : (
              <>
                <p className="text-sm font-bold text-[#fff]">Les étapes</p>
                <ol className="mt-2 space-y-1.5">
                  {p!.reperes.map((x, i) => (
                    <li key={i} className="flex gap-2.5 text-[15px] leading-snug text-[rgba(255,255,255,.9)]">
                      <span aria-hidden className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[rgba(255,255,255,.12)] text-[11px] font-bold">{i + 1}</span>{x}
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>
        </div>

        {qs && qs.length > 0 && (
          <div className="mt-6 rounded-2xl border border-[rgba(255,255,255,.14)] bg-[rgba(255,255,255,.05)] p-4">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#ffd400]">{ep.subject === "Grand oral" ? "Le jury te demande" : "L'examinateur te demande"}</p>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p key={qi} initial={{ opacity: 0, y: reduce ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                className="mt-1.5 font-display text-lg font-bold leading-snug text-[#fff]" aria-live="polite">
                «&#8239;{fr(qs[ordre[qi % ordre.length]])}&#8239;»
              </motion.p>
            </AnimatePresence>
            <button type="button" onClick={() => setQi(n => n + 1)} className="ss-btn mt-3 !min-h-11 text-sm text-[#fff] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,.35)] hover:shadow-[inset_0_0_0_1.5px_#fff]">
              <Shuffle className="h-4 w-4" /> Autre question
            </button>
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button type="button" onClick={suivant} className="ss-btn ss-btn-white ss-shine min-h-12 px-6 text-[15px]">
            {kind === "prep" ? <><Mic className="h-4 w-4" /> Commencer le passage</> : part < ep.parts.length - 1 ? <>Partie suivante <ArrowRight className="h-4 w-4" /></> : <><Square className="h-4 w-4 fill-current" /> Terminer l&apos;oral</>}
          </button>
          <button type="button" onClick={onStop} className="ss-btn min-h-12 text-[rgba(255,255,255,.8)] hover:text-[#fff]">Arrêter</button>
        </div>
      </section>
    </div>
  )
}

/** Après l'oral : les temps, la réécoute, la grille pour se juger, et le texte qui revient au bon moment */
function Bilan({ ep, sujet, durees, audio, micState, onUpdated, again, back }: {
  ep: Epreuve; sujet: Chapter | null; durees: number[]; audio: Audio; micState: string
  onUpdated: (c: Chapter) => void; again: () => void; back: () => void
}) {
  const [checks, setChecks] = useState<boolean[]>(() => ep.bilan.map(() => false))
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const n = checks.filter(Boolean).length
  const ext = audio?.type.includes("mp4") ? "m4a" : audio?.type.includes("ogg") ? "ogg" : "webm"
  const fichier = `oral-${ep.subject === "Grand oral" ? "grand-oral" : "francais"}-${new Date().toISOString().slice(0, 10)}.${ext}`

  const noter = async (r: Rating) => {
    if (!sujet) return
    if (dejaCompte(sujet)) { setNote(`Déjà compté il y a moins de ${PAUSE_MIN} minutes : la mémoire avance une fois par séance.`); return }
    setBusy(true)
    try {
      const u = await reviewChapter(sujet, r)
      onUpdated(u)
      setNote(`C'est noté. ${ep.sujet === "question" ? "Cette question" : "Ce texte"} revient ${dansJours(joursAvantRappel(u.stability))}.`)
    } catch { setNote("L'enregistrement a échoué. Réessaie.") }
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHero compact kicker={ep.nom} icon={Mic} title={<>Oral terminé. <Em>Réécoute-toi.</Em></>}
        sub={sujet ? fr(`${ep.sujet === "question" ? "Question" : "Texte"} : ${sujet.name}`) : "Entraînement libre"} />

      <section aria-labelledby="temps" className="ss-card p-5 sm:p-6">
        <h2 id="temps" className="font-display text-lg font-bold text-ink">Tes temps</h2>
        <ul className="mt-3 space-y-3">
          {ep.parts.map((p, i) => {
            const d = durees[i]
            if (d == null) return null
            const off = p.minutes * 60, ratio = d / off
            return (
              <li key={i}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-ink">{p.titre}</p>
                  <p className="text-sm tabular-nums text-ink-2"><b className="text-ink">{duree(d)}</b> sur {p.minutes} min</p>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"><div className={cn("h-full rounded-full", ratio > 1.05 ? "bg-[var(--seal)]" : ratio < 0.7 ? "bg-gold" : "bg-brand")} style={{ width: `${Math.min(100, ratio * 100)}%` }} /></div>
                <p className="mt-1 text-sm text-ink-2">{ratio > 1.05 ? "Trop long : le jury t'aurait arrêté avant la fin." : ratio < 0.7 ? "Un peu court : développe davantage tes exemples." : "Bon rythme."}</p>
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="reecoute" className="ss-card p-5 sm:p-6">
        <h2 id="reecoute" className="font-display text-lg font-bold text-ink">Ta réécoute</h2>
        {audio ? (
          <>
            <audio controls src={audio.url} className="mt-3 w-full" />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <a href={audio.url} download={fichier} className="ss-btn ss-btn-ghost !min-h-11 text-sm"><Download className="h-4 w-4" /> Télécharger</a>
              <p className="text-sm text-ink-2">Rien n&apos;est envoyé. Le son disparaît quand tu quittes la page, sauf si tu le télécharges.</p>
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-2">
            {micState === "refuse" ? "Le micro a été refusé : autorise-le dans ton navigateur pour te réécouter la prochaine fois."
              : micState === "indispo" ? "Ce navigateur ne permet pas l'enregistrement. Essaie avec Chrome, Edge, Firefox ou Safari à jour."
              : "Pas d'enregistrement cette fois. Coche « M'enregistrer » avant de commencer : c'est en se réécoutant qu'on entend ses tics."}
          </p>
        )}
      </section>

      <section aria-labelledby="grille" className="ss-card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="grille" className="font-display text-lg font-bold text-ink">{audio ? "En te réécoutant, coche ce qui est vrai" : "Coche ce qui est vrai"}</h2>
          <span className="text-sm font-bold tabular-nums text-ink-2">{n} / {ep.bilan.length}</span>
        </div>
        <ul className="mt-3 space-y-1">
          {ep.bilan.map((x, i) => (
            <li key={i}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl p-2 hover:bg-[var(--paper)]">
                <input type="checkbox" checked={checks[i]} onChange={e => setChecks(cs => cs.map((v, j) => j === i ? e.target.checked : v))} className="mt-0.5 h-5 w-5 flex-shrink-0 accent-[var(--seal)]" />
                <span className="text-[15px] text-ink">{x}</span>
              </label>
            </li>
          ))}
        </ul>
        {n > 0 && n < ep.bilan.length && (
          <p className="mt-3 rounded-xl bg-[var(--paper)] p-3 text-sm text-ink">À travailler la prochaine fois : <b>{ep.bilan.find((_, i) => !checks[i])?.toLowerCase()}</b>.</p>
        )}
      </section>

      {sujet && (
        <section aria-labelledby="memoire-oral" className="ss-card p-5 sm:p-6">
          <h2 id="memoire-oral" className="font-display text-lg font-bold text-ink">{ep.sujet === "question" ? "Cette question" : "Ce texte"}, tu le maîtrises comment&#8239;?</h2>
          <p className="mt-1 text-sm text-ink-2">StudySeal le fera revenir avant que tu l&apos;oublies.</p>
          {note ? <p className="mt-3 text-[15px] font-semibold text-ink" role="status">{note}</p> : (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {RATINGS.map(([r, t]) => <button key={r} type="button" disabled={busy} onClick={() => noter(r)} className="kz-btn min-h-12 rounded-xl border-2 border-line bg-surface text-sm font-bold text-ink hover:border-ink">{t}</button>)}
            </div>
          )}
        </section>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button type="button" onClick={again} className="ss-btn ss-btn-ink"><RotateCcw className="h-4 w-4" /> Recommencer</button>
        <button type="button" onClick={back} className="ss-btn ss-btn-ghost">Changer de {ep.sujet}</button>
        <Link href="/programme" className="ss-btn ss-btn-ghost">Mon programme</Link>
      </div>
    </div>
  )
}
