"use client"

import { useEffect, useState } from "react"
import { BookOpen, X } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
import { getStudyProfile, saveSubjects, saveWeeklyGoal } from "@/lib/study"

/** Paramètres : matières et objectif d'heures par semaine (enregistrés en base) */
export function StudySettings() {
  const [subjects, setSubjects] = useState<string[] | null>(null)
  const [goal, setGoal] = useState(10)
  const [input, setInput] = useState("")
  const [saved, setSaved] = useState(false)

  useEffect(() => { getStudyProfile().then(p => { if (p) { setSubjects(p.subjects); setGoal(p.weeklyGoal) } }) }, [])

  const flash = () => { setSaved(true); setTimeout(() => setSaved(false), 1500) }
  async function update(next: string[]) { setSubjects(next); await saveSubjects(next); flash() }
  function add() {
    const s = input.trim()
    if (!s || !subjects || subjects.some(x => x.toLowerCase() === s.toLowerCase())) { setInput(""); return }
    update([...subjects, s]); setInput("")
  }

  if (!subjects) return null
  return (
    <GlassCard className="p-6">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold text-white"><BookOpen className="h-5 w-5 text-brand" /> Mes études</h2>
        {saved && <span className="text-xs text-green-400">Enregistré ✓</span>}
      </div>
      <p className="mb-4 text-sm text-white/60">Tes matières et ton objectif, synchronisés sur tous tes appareils.</p>

      <div className="mb-3 flex flex-wrap gap-2">
        {subjects.map(s => (
          <span key={s} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1.5 text-sm">
            {s}
            <button onClick={() => update(subjects.filter(x => x !== s))} aria-label={`Retirer ${s}`} className="text-white/65 hover:text-red-400"><X className="h-3.5 w-3.5" /></button>
          </span>
        ))}
        {subjects.length === 0 && <span className="text-sm text-white/50">Aucune matière pour l'instant.</span>}
      </div>
      <div className="mb-6 flex gap-2">
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && add()} placeholder="Ajouter une matière…"
          className="flex-1 rounded-xl border border-line bg-panel px-3 py-2 text-sm text-white placeholder:text-white/65 focus:outline-none" />
        <button onClick={add} className="rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-hover">Ajouter</button>
      </div>

      <label className="mb-2 flex items-center justify-between text-sm">
        <span className="text-white/80">Objectif par semaine</span>
        <span className="font-semibold">{goal} h <span className="font-normal text-white/50">· ≈ {Math.round(goal * 60 / 7)} min/jour</span></span>
      </label>
      <input type="range" min={1} max={40} value={goal} aria-label="Objectif d'heures par semaine"
        onChange={e => setGoal(Number(e.target.value))}
        onPointerUp={() => { saveWeeklyGoal(goal); flash() }} onKeyUp={() => { saveWeeklyGoal(goal); flash() }}
        className="w-full accent-[var(--brand)]" />
    </GlassCard>
  )
}
