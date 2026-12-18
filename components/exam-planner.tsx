"use client"

import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "framer-motion"
import { CalendarClock, Plus, Sparkles, Trash2, X, Loader2 } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
import { createPlannerTask, type PlannerTask } from "@/lib/db"
import {
  addExam, buildRevisionPlan, daysUntil, deleteExam, getStudyProfile, STUDY_EVENT,
  type PlannedSlot, type StudyProfile,
} from "@/lib/study"

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]
const fmtHour = (h: number) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, "0")}`

/** Mes examens + génération du planning de révision de la semaine affichée */
export function ExamPlanner({ weekStart, tasks, onCreated }: {
  weekStart: string; tasks: PlannerTask[]; onCreated: (created: PlannerTask[]) => void
}) {
  const [profile, setProfile] = useState<StudyProfile | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: "", date: "", subject: "" })
  const [preview, setPreview] = useState<PlannedSlot[] | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const load = () => { getStudyProfile().then(setProfile) }
    load()
    window.addEventListener(STUDY_EVENT, load)
    return () => window.removeEventListener(STUDY_EVENT, load)
  }, [])

  const plan = useMemo(() => profile ? buildRevisionPlan({
    subjects: profile.subjects, exams: profile.exams, weeklyGoal: profile.weeklyGoal, weekStart, existing: tasks,
  }) : [], [profile, weekStart, tasks])

  async function submitExam() {
    if (!form.date) return
    await addExam({ name: form.name || "Examen", date: form.date, subject: form.subject || null })
    setForm({ name: "", date: "", subject: "" }); setAdding(false)
  }

  async function confirmPlan() {
    if (!preview) return
    setSaving(true)
    const created: PlannerTask[] = []
    for (const s of preview) {
      const t = await createPlannerTask({ title: s.title, category: "study", day: s.day, start_hour: s.start_hour, duration: s.duration, completed: false, week_start: weekStart })
      if (t) created.push(t)
    }
    onCreated(created); setPreview(null); setSaving(false)
  }

  if (!profile) return null
  const inputCls = "rounded-xl border border-line bg-panel px-3 py-2 text-sm text-white placeholder:text-white/65 focus:outline-none focus:border-[var(--brand)]"

  return (
    <GlassCard className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold"><CalendarClock className="h-5 w-5 text-brand" /> Mes examens</h2>
          <p className="mt-1 text-xs text-white/50">Ajoute tes examens : StudySeal répartit tes révisions en donnant plus de temps aux matières qui approchent.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setAdding(v => !v)} className="flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm text-white/80 hover:text-white">
            <Plus className="h-4 w-4" /> Examen
          </button>
          <button onClick={() => setPreview(plan)} disabled={plan.length === 0}
            className="flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-sm font-semibold text-on-brand hover:bg-brand-hover disabled:opacity-40">
            <Sparkles className="h-4 w-4" /> Planifier mes révisions
          </button>
        </div>
      </div>

      <AnimatePresence>
        {adding && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="mt-4 flex flex-wrap gap-2 overflow-hidden">
            <input className={`${inputCls} min-w-40 flex-1`} placeholder="Nom (ex. Partiel de maths)" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            <input className={inputCls} type="date" min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
            <select className={inputCls} value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}>
              <option value="">Toutes les matières</option>
              {profile.subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <button onClick={submitExam} disabled={!form.date} className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-on-brand disabled:opacity-40">Ajouter</button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-4 flex flex-wrap gap-2">
        {profile.exams.length === 0 && <p className="text-sm text-white/50">Aucun examen à venir.</p>}
        {profile.exams.map(ex => {
          const d = daysUntil(ex.date)
          return (
            <span key={ex.id} className="group inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-sm">
              <span className="font-semibold">{ex.name}</span>
              {ex.subject && <span className="text-white/50">· {ex.subject}</span>}
              <span className={d <= 7 ? "text-orange-300" : "text-white/60"}>{d === 0 ? "aujourd'hui" : `J-${d}`}</span>
              <button onClick={() => deleteExam(ex.id)} aria-label={`Supprimer ${ex.name}`} className="text-white/55 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /></button>
            </span>
          )
        })}
      </div>

      {/* Aperçu du planning proposé, rendu au niveau de la page pour ne pas être rogné par la carte */}
      {typeof document !== "undefined" && createPortal(<AnimatePresence>
        {preview && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setPreview(null)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} onClick={e => e.stopPropagation()}
              className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-surface p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold">Ton planning de révision</h3>
                <button onClick={() => setPreview(null)} aria-label="Fermer"><X className="h-5 w-5 text-white/50" /></button>
              </div>
              <p className="mb-4 text-sm text-white/60">
                {preview.length} créneau{preview.length > 1 ? "x" : ""} de 50 min d'ici dimanche, pour viser {profile.weeklyGoal} h cette semaine. Tu pourras les déplacer ensuite.
              </p>
              <ul className="space-y-1.5">
                {preview.map((s, i) => (
                  <li key={i} className="flex items-center gap-3 rounded-lg bg-panel px-3 py-2 text-sm">
                    <span className="w-10 font-semibold text-white/60">{DAYS[s.day]}</span>
                    <span className="w-14 text-white/60">{fmtHour(s.start_hour)}</span>
                    <span className="flex-1 font-medium">{s.subject}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-5 flex justify-end gap-2">
                <button onClick={() => setPreview(null)} className="rounded-xl px-4 py-2 text-sm text-white/60 hover:text-white">Annuler</button>
                <button onClick={confirmPlan} disabled={saving} className="flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-on-brand hover:bg-brand-hover">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />} Ajouter au planning
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </GlassCard>
  )
}
