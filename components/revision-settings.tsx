"use client"

import { useEffect, useState } from "react"
import { Bell, Timer, Moon, Clock, Trophy, Volume2, Play, Check, Info } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
import { cn } from "@/lib/utils"
import { usePrefs, savePrefs, getPrefs, WEEKDAYS, type Prefs, type LeaderboardChoice } from "@/lib/prefs"
import { END_SOUNDS, playEndSound } from "@/lib/end-sounds"
import { enablePush, disablePush, hasPush, pushSupport, testNotification } from "@/lib/push"
import { sessionTypes } from "@/lib/db"

function Switch({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} role="switch" aria-checked={on} aria-label={label}
      className={cn("relative h-6 w-11 flex-shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-white/20")}>
      <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
    </button>
  )
}

function Chip({ active, onClick, children, disabled, label }: { active: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean; label?: string }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-pressed={active} aria-label={label}
      className={cn("rounded-xl border px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
        active ? "border-transparent bg-brand text-on-brand" : "border-line bg-panel text-white/80 hover:text-white")}>
      {children}
    </button>
  )
}

function Section({ icon: Icon, title, hint, children }: { icon: any; title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0">
      <h3 className="flex items-center gap-2 font-semibold text-white"><Icon className="h-4 w-4 text-brand" /> {title}</h3>
      <p className="mb-3 mt-1 text-sm text-white/60">{hint}</p>
      {children}
    </div>
  )
}

const HOURS = Array.from({ length: 16 }, (_, i) => i + 7) // 7 h → 22 h
const PAUSES: { v: Prefs["timer"]["pause"]; label: string }[] = [
  { v: "auto", label: "Auto" }, { v: 5, label: "5 min" }, { v: 10, label: "10 min" }, { v: 15, label: "15 min" }, { v: 20, label: "20 min" },
]
const DAY_ENDS = [{ v: 0, label: "Minuit" }, { v: 1, label: "1 h" }, { v: 2, label: "2 h" }, { v: 3, label: "3 h" }, { v: 4, label: "4 h" }]
const BOARD: { v: LeaderboardChoice; title: string; text: string }[] = [
  { v: "public", title: "Visible", text: "Ton prénom et ta photo" },
  { v: "sans_photo", title: "Sans photo", text: "Ton prénom et tes initiales" },
  { v: "masque", title: "Masqué", text: "Personne ne te voit, toi tu vois ton rang" },
]

/** Paramètres : rappel, minuteur, jours de repos, fin de journée, classement */
export function RevisionSettings() {
  const { prefs, ready } = usePrefs()
  const [saved, setSaved] = useState(false)
  const [pushOn, setPushOn] = useState<boolean | null>(null)
  const [pushMsg, setPushMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { hasPush().then(setPushOn) }, [])

  async function save(patch: Partial<Prefs>) {
    try { await savePrefs(patch); setSaved(true); setTimeout(() => setSaved(false), 1500) }
    catch { setPushMsg("Enregistrement impossible. Vérifie ta connexion.") }
  }
  const saveTimer = (patch: Partial<Prefs["timer"]>) => save({ timer: { ...getPrefs().timer, ...patch } })

  // Rappel activé sur le compte ET ce navigateur abonné
  const reminderOn = prefs.reminder.on && pushOn === true
  async function toggleReminder() {
    setPushMsg(null)
    if (reminderOn) {
      setBusy(true)
      await disablePush(); setPushOn(false)
      await save({ reminder: { ...prefs.reminder, on: false } })
      setBusy(false)
      return
    }
    setBusy(true)
    const err = await enablePush()
    setBusy(false)
    if (err) { setPushMsg(err); return }
    setPushOn(true)
    await save({ reminder: { ...prefs.reminder, on: true } })
  }

  function toggleRest(n: number) {
    const has = prefs.restDays.includes(n)
    if (!has && prefs.restDays.length >= 2) return
    save({ restDays: has ? prefs.restDays.filter(d => d !== n) : [...prefs.restDays, n].sort() })
  }

  if (!ready) return null
  const t = prefs.timer
  const ios = typeof window !== "undefined" && pushSupport() === "ios-install"

  return (
    <GlassCard className="p-6">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-semibold text-white"><Timer className="h-5 w-5 text-brand" /> Révisions</h2>
        {saved && <span className="flex items-center gap-1 text-xs text-green-400"><Check className="h-3.5 w-3.5" /> Enregistré</span>}
      </div>
      <p className="mb-5 text-sm text-white/60">Ton rythme de travail, synchronisé sur tous tes appareils.</p>

      {/* ── Rappel quotidien ── */}
      <Section icon={Bell} title="Rappel quotidien"
        hint="Une notification si tu n'as pas encore révisé dans la journée, pour garder ta série.">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-3">
          <span className="text-sm text-white/85">{reminderOn ? "Activé sur cet appareil" : "Désactivé"}</span>
          <Switch on={reminderOn} onClick={() => !busy && toggleReminder()} label="Rappel quotidien" />
        </div>
        {reminderOn && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-white/80">
              Me rappeler à
              <select value={prefs.reminder.hour} onChange={e => save({ reminder: { on: true, hour: Number(e.target.value) } })}
                className="rounded-lg border border-line bg-panel px-2 py-1.5 text-white focus:outline-none">
                {HOURS.map(h => <option key={h} value={h}>{h} h</option>)}
              </select>
            </label>
            <button onClick={() => testNotification().catch(() => setPushMsg("Notification d'essai impossible sur cet appareil."))}
              className="rounded-lg border border-line px-3 py-1.5 text-sm text-white/75 hover:text-white">Essayer</button>
          </div>
        )}
        {(pushMsg || (ios && !reminderOn)) && (
          <p className="mt-3 flex gap-2 text-sm text-white/70"><Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
            {pushMsg ?? "Sur iPhone, ajoute d'abord StudySeal à l'écran d'accueil (bouton Partager, puis « Sur l'écran d'accueil »), puis active le rappel depuis l'app."}</p>
        )}
        {prefs.reminder.on && pushOn === false && !pushMsg && (
          <p className="mt-3 text-sm text-white/60">Ton rappel est activé sur un autre appareil. Active-le ici pour le recevoir aussi.</p>
        )}
      </Section>

      {/* ── Minuteur ── */}
      <Section icon={Timer} title="Minuteur" hint="La session prête quand tu ouvres Focus, et ce qui se passe à la fin.">
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-white/55">Session au démarrage</p>
        <div className="flex flex-wrap gap-2">
          {sessionTypes.map(s => (
            <Chip key={s.id} active={t.session === s.id} onClick={() => saveTimer({ session: s.id })}>
              {s.name} <span className="opacity-70">· {s.id === "creative" ? `${t.custom} min` : `${s.duration} min`}</span>
            </Chip>
          ))}
        </div>
        {t.session === "creative" && (
          <label className="mt-3 flex items-center gap-2 text-sm text-white/80">
            Durée du mode Créatif
            <input type="number" min={5} max={180} step={5} defaultValue={t.custom}
              onBlur={e => saveTimer({ custom: Math.min(180, Math.max(5, Number(e.target.value) || 60)) })}
              className="w-20 rounded-lg border border-line bg-panel px-2 py-1.5 text-center text-white focus:outline-none" /> min
          </label>
        )}

        <p className="mb-2 mt-5 text-xs font-medium uppercase tracking-wider text-white/55">Pauses</p>
        <div className="flex flex-wrap gap-2">
          {PAUSES.map(p => <Chip key={String(p.v)} active={t.pause === p.v} onClick={() => saveTimer({ pause: p.v })}>{p.label}</Chip>)}
        </div>
        <p className="mt-2 text-xs text-white/55">
          {t.pause === "auto" ? "Auto : 5 min après une session courte, 10 min après une longue, 15 min toutes les 4 sessions."
            : `Pause longue de ${Math.min(30, Number(t.pause) * 2)} min toutes les 4 sessions.`}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-3">
          <span className="text-sm text-white/85">Lancer la pause automatiquement</span>
          <Switch on={t.autoBreak} onClick={() => saveTimer({ autoBreak: !t.autoBreak })} label="Lancer la pause automatiquement" />
        </div>

        <p className="mb-2 mt-5 text-xs font-medium uppercase tracking-wider text-white/55">Son de fin</p>
        <div className="flex flex-wrap gap-2">
          {END_SOUNDS.map(s => (
            <Chip key={s.id} active={t.sound === s.id} onClick={() => { saveTimer({ sound: s.id }); playEndSound(s.id, t.volume) }}>{s.label}</Chip>
          ))}
        </div>
        {t.sound !== "aucun" && (
          <div className="mt-3 flex items-center gap-3">
            <Volume2 className="h-4 w-4 text-white/60" />
            <input type="range" min={0.1} max={1} step={0.05} defaultValue={t.volume} aria-label="Volume du son de fin"
              onPointerUp={e => saveTimer({ volume: Number((e.target as HTMLInputElement).value) })}
              onKeyUp={e => saveTimer({ volume: Number((e.target as HTMLInputElement).value) })}
              className="flex-1 accent-[var(--brand)]" />
            <button onClick={() => playEndSound(t.sound, getPrefs().timer.volume)} aria-label="Écouter le son de fin"
              className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm text-white/75 hover:text-white">
              <Play className="h-3.5 w-3.5 fill-current" /> Écouter
            </button>
          </div>
        )}
      </Section>

      {/* ── Jours de repos ── */}
      <Section icon={Moon} title="Jours de repos"
        hint="Jusqu'à 2 jours par semaine où tu peux souffler : ta série ne se casse pas si tu ne révises pas.">
        <div className="grid grid-cols-7 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
          {WEEKDAYS.map(d => {
            const on = prefs.restDays.includes(d.n)
            return (
              <Chip key={d.n} active={on} onClick={() => toggleRest(d.n)} label={`Repos le ${d.long}`}
                disabled={!on && prefs.restDays.length >= 2}>{d.short}</Chip>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-white/55">
          {prefs.restDays.length === 0 ? "Aucun jour de repos : il faut réviser tous les jours pour garder ta série."
            : `Repos le ${prefs.restDays.map(n => WEEKDAYS[n - 1].long).join(" et le ")}. Tu peux quand même réviser ces jours-là : ça compte.`}
        </p>
      </Section>

      {/* ── Fin de journée ── */}
      <Section icon={Clock} title="Fin de la journée"
        hint="Tu révises tard ? Une session faite avant cette heure compte encore pour la veille.">
        <div className="flex flex-wrap gap-2">
          {DAY_ENDS.map(d => <Chip key={d.v} active={prefs.dayEnd === d.v} onClick={() => save({ dayEnd: d.v })}>{d.label}</Chip>)}
        </div>
      </Section>

      {/* ── Classement ── */}
      <Section icon={Trophy} title="Tableau d'honneur" hint="Ce que les autres élèves voient de toi dans le classement.">
        <div className="grid gap-2 sm:grid-cols-3">
          {BOARD.map(b => (
            <button key={b.v} onClick={() => save({ leaderboard: b.v })} aria-pressed={prefs.leaderboard === b.v}
              className={cn("rounded-xl border px-4 py-3 text-left transition",
                prefs.leaderboard === b.v ? "border-brand bg-[color-mix(in_srgb,var(--brand)_14%,transparent)]" : "border-line bg-panel hover:border-white/30")}>
              <span className="flex items-center justify-between text-sm font-semibold text-white">
                {b.title} {prefs.leaderboard === b.v && <Check className="h-4 w-4 text-brand" />}
              </span>
              <span className="mt-0.5 block text-xs text-white/60">{b.text}</span>
            </button>
          ))}
        </div>
      </Section>
    </GlassCard>
  )
}
