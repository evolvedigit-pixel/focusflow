"use client"

import { useState } from "react"
import { SkyBackdrop } from "@/components/sky-backdrop"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowLeft, ArrowRight, Play, X } from "lucide-react"
import { Logo } from "@/components/logo"
import { createClient } from "@/lib/supabase/client"
import { saveSubjects, saveWeeklyGoal, addExam } from "@/lib/study"

const SUGGESTIONS = ["Maths", "Français", "Anglais", "Histoire-Géo", "Physique-Chimie", "SVT", "Philo", "Économie", "Droit", "Informatique", "Médecine", "Espagnol"]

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

  async function finish(startSession: boolean) {
    setBusy(true)
    await Promise.all([
      saveSubjects(subjects),
      saveWeeklyGoal(goal),
      examDate ? addExam({ name: examName.trim() || "Examens", date: examDate }).catch(() => null) : null,
    ])
    if (startSession) {
      // Prépare une première session de 10 min dans le timer
      save("ff-focus-timer-v1", { phase: "focus", total: 600, endAt: null, remaining: 600, type: "creative", subject: subjects[0] ?? "", cycle: 0 })
    }
    await markDone()
    router.replace(startSession ? "/focus" : "/dashboard")
  }

  const steps = [
    {
      title: "Qu'est-ce que tu révises ?",
      sub: "Choisis tes matières. Tu pourras suivre ton temps de travail pour chacune.",
      body: (
        <div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => toggle(s)} aria-pressed={subjects.includes(s)}
                className={`rounded-full border px-4 py-2 text-sm transition-colors ${subjects.includes(s) ? "border-[color-mix(in_srgb,var(--brand)_60%,transparent)] bg-[color-mix(in_srgb,var(--brand)_22%,transparent)] text-white" : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25"}`}>
                {s}
              </button>
            ))}
            {subjects.filter(s => !SUGGESTIONS.includes(s)).map(s => (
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
          <input value={examName} onChange={e => setExamName(e.target.value)} placeholder="ex. Partiels de janvier, Bac blanc…"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white placeholder:text-white/55 focus:border-brand focus:outline-none" />
          <input type="date" value={examDate} min={new Date().toISOString().slice(0, 10)} onChange={e => setExamDate(e.target.value)}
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
  ]
  const current = steps[step]

  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <SkyBackdrop />
      <div className="w-full max-w-xl">
        <div className="mb-8 flex items-center justify-between">
          <Logo size={34} />
          <button onClick={() => finish(false)} className="text-sm text-white/65 hover:text-white">Passer</button>
        </div>
        <div className="mb-6 flex gap-2">
          {steps.map((_, i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-brand" : "bg-white/10"}`} />
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}
            className="rounded-3xl border border-line bg-panel p-6 backdrop-blur-xl sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">Étape {step + 1} sur 3</p>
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
          {step < steps.length - 1 ? (
            <button onClick={() => setStep(s => s + 1)} disabled={!current.canNext}
              className="flex items-center gap-2 rounded-xl bg-brand px-6 py-3 font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-40">
              Continuer <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button onClick={() => finish(true)} disabled={busy}
              className="flex items-center gap-2 rounded-xl bg-brand px-6 py-3 font-semibold text-on-brand shadow-[0_10px_30px_color-mix(in_srgb,var(--brand)_45%,transparent)] hover:bg-brand-hover disabled:opacity-60">
              <Play className="h-4 w-4 fill-current" /> Lancer ma première session de 10 min
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
