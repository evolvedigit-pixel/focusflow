"use client"

// « Ta mémoire » en tête de la page Progression :
//   · où tu en seras le jour J, et ce que change un peu plus de temps par jour,
//   · ta mémoire matière par matière, avec les sceaux,
//   · les rappels des 7 prochains jours.

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { getProgramme, type Programme } from "@/lib/programme"
import { isSealed, projection, retention } from "@/lib/memoire"
import { ReadinessRing } from "@/components/sceau"

const DAY = 86_400_000
const STEPS = [25, 50, 75, 100, 125, 150]

export function MemoryProgress() {
  const [prog, setProg] = useState<Programme | null | undefined>(undefined)
  const [minutes, setMinutes] = useState<number | null>(null)

  useEffect(() => { getProgramme().then(setProg).catch(() => setProg(null)) }, [])

  const now = useMemo(() => Date.now(), [])
  const base = prog ? projection(prog.chapters, prog.dailyMinutes, prog.examDate, now) : null
  const m = minutes ?? prog?.dailyMinutes ?? 50
  const what = useMemo(() => prog && m !== prog.dailyMinutes ? projection(prog.chapters, m, prog.examDate, now) : base,
    [prog, m, now, base])

  const subjects = useMemo(() => {
    if (!prog) return []
    const map = new Map<string, { sum: number; n: number; sealed: number }>()
    for (const c of prog.chapters) {
      const e = map.get(c.subject) ?? { sum: 0, n: 0, sealed: 0 }
      e.sum += retention(c, now); e.n++; if (isSealed(c, now)) e.sealed++
      map.set(c.subject, e)
    }
    return [...map.entries()].map(([s, e]) => ({ s, pct: Math.round(e.sum / e.n * 100), n: e.n, sealed: e.sealed }))
      .sort((a, b) => a.pct - b.pct)
  }, [prog, now])

  // Combien de chapitres repassent sous 85 % chaque jour de la semaine qui vient (si on ne fait rien)
  const week = useMemo(() => {
    if (!prog) return []
    return Array.from({ length: 7 }, (_, d) => {
      const t0 = now + d * DAY, t1 = now + (d + 1) * DAY
      const n = prog.chapters.filter(c => c.last_reviewed && retention(c, t0) >= 0.85 && retention(c, t1) < 0.85).length
      const label = d === 0 ? "Auj." : new Date(t0).toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", "")
      return { label, n }
    })
  }, [prog, now])

  if (prog === undefined) return <div className="h-[220px] animate-pulse rounded-3xl border border-line bg-surface" />
  if (!prog || prog.chapters.length === 0) {
    return (
      <section className="rounded-3xl border border-dashed border-line-strong p-6 text-center">
        <h2 className="font-display text-xl font-bold text-ink">Ta mémoire apparaîtra ici</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">Crée ton programme pour voir où tu en seras le jour J, matière par matière.</p>
        <Link href="/programme" className="kz-cta mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold">Créer mon programme <ArrowRight className="h-4 w-4" /></Link>
      </section>
    )
  }
  const maxWeek = Math.max(1, ...week.map(w => w.n))
  const gain = what && base ? what.readyPct - base.readyPct : 0

  return (
    <section aria-labelledby="ta-memoire" className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <div className="rounded-3xl border border-line bg-surface p-5 shadow-[var(--shadow)] sm:p-6">
        <h2 id="ta-memoire" className="font-display text-xl font-bold text-ink">Le jour J</h2>
        <p className="mt-1 text-sm text-ink-2">Où tu en seras à l&apos;examen si tu suis ton plan chaque soir.</p>
        {what ? (
          <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
            <ReadinessRing pct={what.readyPct} size={128} />
            <div className="w-full min-w-0 flex-1">
              <p className="text-sm text-ink-2">Si tu révises chaque jour…</p>
              <p className="mt-0.5 font-display text-2xl font-bold text-ink">{m} min par jour</p>
              <input type="range" min={0} max={STEPS.length - 1} step={1} value={STEPS.findIndex(s => s >= m) < 0 ? STEPS.length - 1 : STEPS.findIndex(s => s >= m)}
                onChange={e => setMinutes(STEPS[Number(e.target.value)])} aria-label="Minutes de révision par jour"
                className="mt-3 w-full accent-[var(--seal)]" />
              <p className="mt-2 min-h-[2.5rem] text-sm text-ink-2" aria-live="polite">
                {minutes == null || m === prog.dailyMinutes
                  ? <>C'est ton rythme actuel. Examen dans <b className="text-ink">{what.daysLeft} jours</b>.</>
                  : gain > 0 ? <><b className="text-brand">+{gain} points</b> le jour J par rapport à ton rythme actuel ({prog.dailyMinutes} min).</>
                  : gain < 0 ? <><b className="text-ink">{gain} points</b> par rapport à ton rythme actuel ({prog.dailyMinutes} min).</>
                  : <>Même résultat qu'avec ton rythme actuel.</>}
              </p>
              {minutes != null && minutes !== prog.dailyMinutes && (
                <Link href="/programme" className="text-sm font-bold text-brand underline underline-offset-2">Changer mon rythme</Link>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-2">Ajoute la date de ton examen dans <Link href="/programme" className="font-bold text-brand underline">Mon programme</Link> pour voir la projection.</p>
        )}
      </div>

      <div className="grid gap-4">
        <div className="rounded-3xl border border-line bg-surface p-5 shadow-[var(--shadow)]">
          <h3 className="font-display text-lg font-bold text-ink">Matière par matière</h3>
          <ul className="mt-3 space-y-2.5">
            {subjects.map(x => (
              <li key={x.s}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-bold text-ink">{x.s}</span>
                  <span className="flex-shrink-0 tabular-nums text-ink-2"><b className="text-ink">{x.pct}&nbsp;%</b> · {x.sealed}/{x.n} scellés</span>
                </div>
                <span className="mt-1 block h-2 overflow-hidden rounded-full bg-line">
                  <span className={`block h-full rounded-full ${x.pct >= 70 ? "bg-brand" : x.pct >= 45 ? "bg-gold" : "bg-ink-fade"}`} style={{ width: `${Math.max(3, x.pct)}%` }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-line bg-surface p-5 shadow-[var(--shadow)]">
          <h3 className="font-display text-lg font-bold text-ink">Rappels de la semaine</h3>
          <p className="text-xs text-ink-2">Chapitres qui vont commencer à s'effacer, jour par jour</p>
          <div className="mt-3 flex items-end gap-2" role="img" aria-label={week.map(w => `${w.label} : ${w.n}`).join(", ")}>
            {week.map(w => (
              <div key={w.label} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-xs font-bold tabular-nums text-ink">{w.n || ""}</span>
                <span className="flex h-16 w-full items-end"><span className="w-full rounded-t-md bg-ink-fade" style={{ height: `${Math.max(4, (w.n / maxWeek) * 100)}%` }} /></span>
                <span className="text-[11px] font-bold capitalize text-ink-2">{w.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
