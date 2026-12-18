"use client"

// Focus relié au programme : on révise un chapitre précis du plan du soir,
// et à la fin on dit comment ça s'est passé. Le chapitre est mis à jour
// (et scellé s'il est ancré pour longtemps).

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, Loader2, Route, X } from "lucide-react"
import { getProgramme, reviewChapter, type Programme } from "@/lib/programme"
import { type Chapter, type Rating, isSealed, planToday, retention, reviewsToSeal } from "@/lib/memoire"
import { ChapterSeal, InkBar } from "@/components/sceau"
import { cn } from "@/lib/utils"

const KEY = "kz-focus-chapter"

function readStored(): string | null {
  try { return localStorage.getItem(KEY) } catch { return null }
}
function writeStored(id: string | null) {
  try { if (id) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY) } catch {}
}

/** Jours avant que le chapitre repasse sous 85 % (prochaine révision conseillée) */
export function daysToNextReview(ch: Chapter) {
  return Math.max(1, Math.round(-ch.stability * Math.log(0.85)))
}

export function useFocusChapter() {
  const [prog, setProg] = useState<Programme | null>(null)
  const [chapterId, setChapterId] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("chapitre")
    const id = q ?? readStored()
    if (q) { writeStored(q); const u = new URL(window.location.href); u.searchParams.delete("chapitre"); window.history.replaceState(null, "", u.pathname + u.search) }
    getProgramme().then(p => {
      setProg(p)
      if (id && p?.chapters.some(c => c.id === id)) setChapterId(id)
      else writeStored(null)
    }).catch(() => {}).finally(() => setReady(true))
  }, [])

  const chapter = prog?.chapters.find(c => c.id === chapterId) ?? null
  const plan = prog ? planToday(prog.chapters, prog.dailyMinutes, prog.examDate) : []

  const choose = useCallback((id: string | null) => { setChapterId(id); writeStored(id) }, [])
  const replace = useCallback((ch: Chapter) => {
    setProg(p => p ? { ...p, chapters: p.chapters.map(c => c.id === ch.id ? ch : c) } : p)
  }, [])

  return { ready, prog, chapter, plan, choose, replace }
}

/** Au-dessus du minuteur : le chapitre en cours, ou les chapitres proposés ce soir */
export function ChapterBar({ ready, prog, chapter, plan, choose, locked }:
  ReturnType<typeof useFocusChapter> & { locked: boolean }) {
  if (!ready) return <div className="h-[76px]" />
  if (!prog || prog.chapters.length === 0) {
    return (
      <Link href="/programme" className="kz-lift flex w-full max-w-md items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-surface/60 p-3.5 text-left">
        <Route className="h-5 w-5 flex-shrink-0 text-brand" />
        <span className="min-w-0 flex-1 text-sm"><b className="block text-ink">Révise un chapitre précis</b><span className="text-ink-2">Crée ton programme : StudySeal choisira quoi revoir ce soir.</span></span>
        <ArrowRight className="h-4 w-4 text-ink-2" />
      </Link>
    )
  }
  if (chapter) {
    const r = retention(chapter)
    return (
      <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow)]">
        <ChapterSeal name={chapter.name} sealed={isSealed(chapter)} size={44} />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-2">{chapter.subject}</p>
          <p className="truncate font-bold text-ink">{chapter.name}</p>
          <div className="mt-1.5 flex items-center gap-2"><InkBar r={r} className="flex-1" /><span className="text-xs font-bold tabular-nums text-ink-2">{chapter.last_reviewed ? `${Math.round(r * 100)} %` : "nouveau"}</span></div>
        </div>
        {!locked && (
          <button onClick={() => choose(null)} aria-label="Changer de chapitre" className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-ink-2 hover:bg-muted hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    )
  }
  if (locked) return null
  const options = plan.length ? plan : prog.chapters.slice().sort((a, b) => retention(a) - retention(b)).slice(0, 3)
  return (
    <div className="w-full max-w-xl text-center">
      <p className="mb-2 text-sm font-bold text-ink-2">{plan.length ? "Ce soir, StudySeal te propose" : "Rien d'urgent ce soir. Si tu veux prendre de l'avance"}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {options.map(c => (
          <button key={c.id} onClick={() => choose(c.id)}
            className="kz-lift inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface py-1.5 pl-1.5 pr-4 text-sm font-bold text-ink shadow-[var(--shadow)] hover:border-ink">
            <ChapterSeal name={c.name} sealed={isSealed(c)} size={30} />
            <span className="max-w-[12rem] truncate">{c.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

const RATINGS: { id: Rating; label: string; hint: string }[] = [
  { id: "dur", label: "Dur", hint: "J'ai bloqué souvent" },
  { id: "moyen", label: "Moyen", hint: "Ça revient, avec effort" },
  { id: "facile", label: "Facile", hint: "Je le maîtrise" },
]

/** Fin de session : « comment c'était ? » → le chapitre est mis à jour, le sceau tombe s'il est ancré */
export function ReviewDialog({ chapter, next, onSaved, onClose, onNext }:
  { chapter: Chapter | null; next: Chapter | null; onSaved: (c: Chapter) => void; onClose: () => void; onNext: (c: Chapter) => void }) {
  const [saving, setSaving] = useState<Rating | null>(null)
  const [done, setDone] = useState<{ before: Chapter; after: Chapter } | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => { setDone(null); setSaving(null); setError(false) }, [chapter?.id])

  async function rate(r: Rating) {
    if (!chapter || saving) return
    setSaving(r); setError(false)
    try {
      const after = await reviewChapter(chapter, r)
      onSaved(after)
      setDone({ before: chapter, after })
    } catch { setError(true) } finally { setSaving(null) }
  }

  const sealedNow = done ? isSealed(done.after) : false
  const newlySealed = done ? sealedNow && !isSealed(done.before) : false

  return (
    <AnimatePresence>
      {chapter && (
        <motion.div key="review" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[86] flex items-end justify-center bg-black/45 p-3 backdrop-blur-sm sm:items-center"
          role="dialog" aria-modal="true" aria-labelledby="review-title">
          <motion.div initial={{ y: 24, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 24 }}
            className="w-full max-w-md rounded-[28px] border border-line bg-surface p-6 text-center shadow-2xl">
            {!done ? (
              <>
                <ChapterSeal name={chapter.name} sealed={isSealed(chapter)} size={56} className="mx-auto" />
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-2">{chapter.subject}</p>
                <h2 id="review-title" className="mt-1 font-display text-2xl font-bold text-ink">Comment s'est passé « {chapter.name} » ?</h2>
                <p className="mt-2 text-sm text-ink-2">Ta réponse règle la date de ta prochaine révision.</p>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  {RATINGS.map(r => (
                    <button key={r.id} onClick={() => rate(r.id)} disabled={!!saving}
                      className={cn("kz-btn flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-3 text-center disabled:opacity-60",
                        r.id === "facile" ? "border-brand" : r.id === "moyen" ? "border-gold" : "border-line-strong", "hover:bg-muted")}>
                      {saving === r.id ? <Loader2 className="h-5 w-5 animate-spin" /> : <span className="font-display text-lg font-bold text-ink">{r.label}</span>}
                      <span className="text-[11px] font-semibold leading-tight text-ink-2">{r.hint}</span>
                    </button>
                  ))}
                </div>
                {error && <p className="mt-3 text-sm font-bold text-seal" role="alert">Pas enregistré. Vérifie ta connexion et réessaie.</p>}
                <button onClick={onClose} className="mt-4 min-h-11 text-sm font-bold text-ink-2 hover:text-ink">Plus tard</button>
              </>
            ) : (
              <div aria-live="polite">
                <ChapterSeal name={done.after.name} sealed={sealedNow} size={76} stamp={newlySealed} className="mx-auto" />
                <h2 id="review-title" className="mt-5 font-display text-2xl font-bold text-ink">
                  {newlySealed ? "Sceau posé." : sealedNow ? "Toujours scellé." : "C'est noté."}
                </h2>
                <p className="mt-2 text-ink-2">
                  {newlySealed ? <>« {done.after.name} » tient maintenant plus d'une semaine sans rappel.</>
                    : sealedNow ? <>Ton sceau sur « {done.after.name} » est renforcé.</>
                    : <>Encore environ {reviewsToSeal(done.after)} révision{reviewsToSeal(done.after) > 1 ? "s" : ""} au bon moment avant le sceau.</>}
                </p>
                <p className="mt-3 inline-flex rounded-full bg-muted px-3 py-1.5 text-sm font-bold text-ink">
                  Prochain rappel conseillé dans {daysToNextReview(done.after)} jour{daysToNextReview(done.after) > 1 ? "s" : ""}
                </p>
                <div className="mt-6 space-y-2">
                  {next && (
                    <button onClick={() => onNext(next)} className="kz-cta flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-4 font-bold">
                      Chapitre suivant : {next.name} <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  <button onClick={onClose} className="min-h-11 w-full rounded-2xl text-sm font-bold text-ink-2 hover:text-ink">
                    {next ? "J'arrête là ce soir" : "Fermer"}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
