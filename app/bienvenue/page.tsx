"use client"

import { useEffect, useState } from "react"
import { SkyBackdrop } from "@/components/sky-backdrop"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowLeft, ArrowRight, Library, Play, X } from "lucide-react"
import { Logo } from "@/components/logo"
import { createClient } from "@/lib/supabase/client"
import { saveSubjects, saveWeeklyGoal, addExam } from "@/lib/study"
import { savePrefs } from "@/lib/prefs"
import { listFiches, couleurMatiere, niveauLabel, type FicheMeta } from "@/lib/fiches"

type Classe = "seconde" | "premiere" | "terminale" | "sup"
const CLASSES: { id: Classe; label: string; sub: string }[] = [
  { id: "seconde", label: "Seconde", sub: "Le tronc commun" },
  { id: "premiere", label: "Première", sub: "Bac de français, spécialités" },
  { id: "terminale", label: "Terminale", sub: "Bac, philo, grand oral" },
  { id: "sup", label: "Études sup", sub: "Fac, BTS, prépa, école" },
]
// Les matières proposées dépendent de la classe (les noms des matières du lycée sont ceux des fiches)
const SUGGESTIONS: Record<Classe, string[]> = {
  seconde: ["Maths", "Français", "Physique-chimie", "SVT", "SES", "Histoire", "Géographie", "SNT", "Anglais", "Espagnol"],
  premiere: ["Français", "Maths", "Physique-chimie", "SVT", "SES", "Histoire", "Géographie", "HGGSP", "Enseignement scientifique", "Anglais", "Espagnol"],
  terminale: ["Philosophie", "Maths", "Physique-chimie", "SVT", "SES", "Histoire", "Géographie", "HGGSP", "Enseignement scientifique", "Grand oral", "Anglais", "Espagnol"],
  sup: ["Maths", "Droit", "Économie", "Médecine", "Informatique", "Gestion", "Langues", "Lettres", "Physique", "Biologie", "Histoire", "Psychologie"],
}

async function markDone() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) await supabase.from("profiles").update({ onboarding_completed: true }).eq("id", user.id)
}

function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}

export default function Bienvenue() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [classe, setClasse] = useState<Classe | null>(null)
  const [fiches, setFiches] = useState<FicheMeta[] | null>(null)
  const [subjects, setSubjects] = useState<string[]>([])
  const [custom, setCustom] = useState("")
  const [examName, setExamName] = useState("")
  const [examDate, setExamDate] = useState("")
  const [goal, setGoal] = useState(10)
  const [busy, setBusy] = useState(false)

  function toggle(s: string) {
    setSubjects(p => (p.includes(s) ? p.filter(x => x !== s) : [...p, s].slice(0, 12)))
  }
  function addCustom() {
    const s = custom.trim().slice(0, 40)
    if (s && !subjects.includes(s)) setSubjects(p => [...p, s])
    setCustom("")
  }

  // Les fiches prêtes de sa classe, pour les lui proposer à la fin
  const lycee = classe && classe !== "sup" ? classe : null
  useEffect(() => {
    if (!lycee) { setFiches(null); return }
    let live = true
    listFiches(lycee).then(f => live && setFiches(f)).catch(() => live && setFiches([]))
    return () => { live = false }
  }, [lycee])

  function choose(c: Classe) {
    // Changer de classe repart d'une liste de matières vide (les suggestions ne sont plus les mêmes)
    if (c !== classe) setSubjects(p => p.filter(x => !SUGGESTIONS[classe ?? c].includes(x)))
    setClasse(c)
  }

  async function finish(next: "focus" | "fiches" | "dashboard") {
    setBusy(true)
    await Promise.all([
      saveSubjects(subjects),
      saveWeeklyGoal(goal),
      classe ? savePrefs({ niveau: classe }).catch(() => null) : null,
      examDate ? addExam({ name: examName.trim() || "Examens", date: examDate }).catch(() => null) : null,
    ])
    if (next === "focus") {
      // Prépare une première session de 10 min dans le timer
      save("ff-focus-timer-v1", { phase: "focus", total: 600, endAt: null, remaining: 600, type: "creative", subject: subjects[0] ?? "", cycle: 0 })
    }
    await markDone()
    router.replace(next === "focus" ? "/focus" : next === "fiches" ? `/fiches?niveau=${lycee ?? "terminale"}` : "/dashboard")
  }

  const suggestions = SUGGESTIONS[classe ?? "sup"]
  // Fiches de sa classe, regroupées par matière, celles qu'il a choisies en premier
  const parMatiere = (() => {
    const m = new Map<string, { n: number; offerte?: FicheMeta }>()
    for (const f of fiches ?? []) {
      const e = m.get(f.matiere) ?? { n: 0 }
      e.n++; if (f.apercu) e.offerte = f
      m.set(f.matiere, e)
    }
    return [...m.entries()].sort((a, b) => Number(subjects.includes(b[0])) - Number(subjects.includes(a[0])))
  })()

  const steps = [
    {
      title: "En quelle classe es-tu ?",
      sub: "StudySeal te propose ensuite les matières, les chapitres et les fiches de ta classe.",
      body: (
        <div role="radiogroup" aria-label="Ta classe" className="grid gap-2 sm:grid-cols-2">
          {CLASSES.map(c => (
            <button key={c.id} type="button" role="radio" aria-checked={classe === c.id} onClick={() => choose(c.id)}
              className={`rounded-2xl border px-4 py-3.5 text-left transition-colors ${classe === c.id ? "border-[color-mix(in_srgb,var(--brand)_60%,transparent)] bg-[color-mix(in_srgb,var(--brand)_22%,transparent)]" : "border-white/10 bg-white/[0.03] hover:border-white/25"}`}>
              <span className="block font-semibold text-white">{c.label}</span>
              <span className="mt-0.5 block text-sm text-white/65">{c.sub}</span>
            </button>
          ))}
        </div>
      ),
      canNext: !!classe,
    },
    {
      title: "Qu'est-ce que tu révises ?",
      sub: "Choisis tes matières. Tu pourras suivre ton temps de travail pour chacune.",
      body: (
        <div>
          <div className="flex flex-wrap gap-2">
            {suggestions.map(s => (
              <button key={s} onClick={() => toggle(s)} aria-pressed={subjects.includes(s)}
                className={`rounded-full border px-4 py-2 text-sm transition-colors ${subjects.includes(s) ? "border-[color-mix(in_srgb,var(--brand)_60%,transparent)] bg-[color-mix(in_srgb,var(--brand)_22%,transparent)] text-white" : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25"}`}>
                {s}
              </button>
            ))}
            {subjects.filter(s => !suggestions.includes(s)).map(s => (
              <button key={s} onClick={() => toggle(s)} className="inline-flex items-center gap-1 rounded-full border px-4 py-2 text-sm border-[color-mix(in_srgb,var(--brand)_60%,transparent)] bg-[color-mix(in_srgb,var(--brand)_22%,transparent)] text-white">
                {s} <X className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <input value={custom} onChange={e => setCustom(e.target.value)} onKeyDown={e => e.key === "Enter" && addCustom()}
              placeholder="Une autre matière…" className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-white placeholder:text-white/55 focus:border-brand focus:outline-none" />
            <button onClick={addCustom} className="rounded-xl border border-white/10 px-4 text-sm text-white/70 hover:text-white">Ajouter</button>
          </div>
        </div>
      ),
      canNext: subjects.length > 0,
    },
    {
      title: "Ton prochain examen, c'est quand ?",
      sub: "StudySeal t'affichera le compte à rebours. Tu peux passer cette étape.",
      body: (
        <div className="space-y-3">
          <input value={examName} onChange={e => setExamName(e.target.value)} aria-label="Nom de l'examen"
            placeholder={classe === "sup" ? "ex. Partiels de janvier, concours…" : classe === "premiere" ? "ex. Bac de français, bac blanc…" : "ex. Bac, bac blanc…"}
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white placeholder:text-white/55 focus:border-brand focus:outline-none" />
          <input type="date" aria-label="Date de l'examen" value={examDate} min={new Date().toISOString().slice(0, 10)} onChange={e => setExamDate(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white [color-scheme:dark] focus:border-brand focus:outline-none" />
        </div>
      ),
      canNext: true,
    },
    {
      title: "Combien d'heures par semaine ?",
      sub: "Un objectif réaliste que tu peux tenir. Tu pourras le changer à tout moment.",
      body: (
        <div>
          <div className="text-center">
            <span className="text-6xl font-black text-white" style={{ fontFamily: "var(--font-display)" }}>{goal} h</span>
            <p className="mt-1 text-sm text-white/50">soit environ {Math.round((goal * 60) / 7)} min par jour</p>
          </div>
          <input type="range" min={2} max={40} value={goal} onChange={e => setGoal(Number(e.target.value))}
            className="mt-6 w-full accent-[var(--brand)]" aria-label="Objectif d'heures par semaine" />
          <div className="mt-1 flex justify-between text-xs text-white/65"><span>2 h</span><span>40 h</span></div>
        </div>
      ),
      canNext: true,
    },
    ...(lycee && fiches && fiches.length ? [{
      title: `${fiches.length} fiches de ${niveauLabel(lycee)} t'attendent.`,
      sub: "Une page par chapitre : l'essentiel, la méthode, le piège, et des questions pour vérifier. Une fiche par matière est offerte pendant ton essai.",
      body: (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {parMatiere.map(([m, e]) => (
            <li key={m} className={`flex min-w-0 items-center gap-3 rounded-2xl border px-4 py-3 ${subjects.includes(m) ? "border-[color-mix(in_srgb,var(--brand)_35%,transparent)] bg-[color-mix(in_srgb,var(--brand)_6%,transparent)]" : "border-white/10 bg-white/[0.03]"}`}>
              <span aria-hidden className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: couleurMatiere(m) }} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-white">{m}</span>
                <span className="block truncate text-[13px] text-white/65">{e.offerte ? `Offerte : ${e.offerte.titre}` : "Avec l'accès à vie"}</span>
              </span>
              <span className="text-sm font-semibold tabular-nums text-white/80">{e.n}</span>
            </li>
          ))}
        </ul>
      ),
      canNext: true,
    }] : []),
  ]
  const current = steps[Math.min(step, steps.length - 1)]
  const last = step >= steps.length - 1
  const showsFiches = last && !!lycee && !!fiches?.length

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <SkyBackdrop />
      <div className="w-full max-w-xl">
        <div className="mb-8 flex items-center justify-between">
          <Logo size={34} />
          <button onClick={() => finish("dashboard")} className="text-sm text-white/65 hover:text-white">Passer</button>
        </div>
        <div className="mb-6 flex gap-2">
          {steps.map((_, i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand" : "bg-white/10"}`} />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}
            className="rounded-3xl border border-line bg-panel p-6 backdrop-blur-xl sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">{`Étape ${Math.min(step, steps.length - 1) + 1} sur ${steps.length}`}</p>
            <h1 className="mt-2 text-2xl font-black text-white sm:text-3xl" style={{ fontFamily: "var(--font-display)" }}>{current.title}</h1>
            <p className="mb-6 mt-2 text-sm text-white/60">{current.sub}</p>
            {current.body}
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex items-center justify-between gap-3">
          <button onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}
            className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm text-white/60 hover:text-white disabled:invisible">
            <ArrowLeft className="h-4 w-4" /> Retour
          </button>
          {!last ? (
            <button onClick={() => setStep(s => s + 1)} disabled={!current.canNext}
              className="flex items-center gap-2 rounded-xl bg-brand px-6 py-3 font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-40">
              Continuer <ArrowRight className="h-4 w-4" />
            </button>
          ) : showsFiches ? (
            <div className="flex flex-1 flex-col-reverse gap-2 sm:flex-none sm:flex-row sm:justify-end">
              <button onClick={() => finish("focus")} disabled={busy}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-white/85 hover:text-white disabled:opacity-60">
                <Play className="h-4 w-4 fill-current" /> Une session de 10 min
              </button>
              <button onClick={() => finish("fiches")} disabled={busy}
                className="flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 font-semibold text-on-brand shadow-[0_10px_30px_color-mix(in_srgb,var(--brand)_45%,transparent)] hover:bg-brand-hover disabled:opacity-60">
                <Library className="h-4 w-4" /> Voir mes fiches
              </button>
            </div>
          ) : (
            <button onClick={() => finish("focus")} disabled={busy}
              className="flex items-center gap-2 rounded-xl bg-brand px-6 py-3 font-semibold text-on-brand shadow-[0_10px_30px_color-mix(in_srgb,var(--brand)_45%,transparent)] hover:bg-brand-hover disabled:opacity-60">
              <Play className="h-4 w-4 fill-current" /> Lancer ma première session de 10 min
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
