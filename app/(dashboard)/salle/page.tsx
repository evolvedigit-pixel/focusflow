"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Users, Plus, ArrowRight, Loader2, Link2 } from "lucide-react"
import { GlassCard } from "@/components/ui/glass-card"
import { createRoom, getMyRooms, joinRoom, type Room } from "@/lib/rooms"

const DURATIONS = [25, 45, 50]
const field = "w-full rounded-xl border border-line bg-panel px-3 py-2.5 text-sm text-white placeholder:text-white/55 focus:outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--brand)_40%,transparent)]"

export default function SallesPage() {
  const router = useRouter()
  const [rooms, setRooms] = useState<Room[] | null>(null)
  const [name, setName] = useState("")
  const [minutes, setMinutes] = useState(25)
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { getMyRooms().then(setRooms) }, [])

  async function create() {
    setBusy(true); setError(null)
    const r = await createRoom(name || "Salle d'étude", minutes)
    if (r) router.push(`/salle/${r.code}`)
    else { setBusy(false); setError("La salle n'a pas pu être créée. Vérifie ta connexion.") }
  }

  async function join() {
    // On accepte le code seul ou le lien complet
    const c = code.trim().split("/").pop()?.toUpperCase() ?? ""
    if (c.length < 4) return
    setBusy(true); setError(null)
    const r = await joinRoom(c)
    if (r.code) router.push(`/salle/${r.code}`)
    else { setBusy(false); setError(r.error === "complete" ? "Cette salle est complète (30 personnes)." : "Aucune salle avec ce code.") }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Salle d'étude</h1>
        <p className="mt-1 text-sm text-white/65">Un timer partagé avec tes amis. Chacun travaille de son côté, mais ensemble.</p>
      </div>

      <GlassCard className="relative overflow-hidden p-6" hover={false}>
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand/20 blur-3xl" />
        <div className="relative">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Plus className="h-5 w-5 text-brand" /> Créer une salle</h2>
          <p className="mt-1 text-sm text-white/65">Tu reçois un lien à envoyer à tes amis, sur Insta, WhatsApp ou Discord.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
            <input value={name} onChange={e => setName(e.target.value)} maxLength={50} onKeyDown={e => e.key === "Enter" && create()}
              placeholder="Ex. : Révisions bac, Groupe de maths…" className={field} aria-label="Nom de la salle" />
            <div className="flex gap-1 rounded-xl border border-line bg-panel p-1" role="radiogroup" aria-label="Durée d'une session">
              {DURATIONS.map(d => (
                <button key={d} role="radio" aria-checked={minutes === d} onClick={() => setMinutes(d)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${minutes === d ? "bg-brand text-on-brand" : "text-white/70 hover:text-white"}`}>{d} min</button>
              ))}
            </div>
          </div>
          <button onClick={create} disabled={busy}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand font-bold text-on-brand shadow-[0_10px_30px_color-mix(in_srgb,var(--brand)_40%,transparent)] hover:bg-brand-hover disabled:opacity-60 sm:w-auto sm:px-7">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Users className="h-5 w-5" />} Créer et inviter
          </button>
        </div>
      </GlassCard>

      <GlassCard className="p-5" hover={false}>
        <h2 className="flex items-center gap-2 font-semibold"><Link2 className="h-5 w-5 text-brand" /> Rejoindre avec un code</h2>
        <div className="mt-3 flex gap-2">
          <input value={code} onChange={e => setCode(e.target.value)} onKeyDown={e => e.key === "Enter" && join()}
            placeholder="Code ou lien" className={field + " min-w-0 font-mono uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal placeholder:font-sans"} aria-label="Code de la salle" />
          <button onClick={join} disabled={busy || code.trim().length < 4}
            className="flex-shrink-0 rounded-xl border border-line bg-panel px-4 text-sm font-semibold hover:border-[color-mix(in_srgb,var(--brand)_40%,transparent)] disabled:opacity-50">Rejoindre</button>
        </div>
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      </GlassCard>

      {rooms && rooms.length > 0 && (
        <div>
          <h2 className="mb-2 px-1 text-sm font-semibold uppercase tracking-wider text-white/60">Mes salles</h2>
          <div className="space-y-2">
            {rooms.map(r => (
              <Link key={r.id} href={`/salle/${r.code}`}
                className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-4 backdrop-blur-xl transition-colors hover:border-[color-mix(in_srgb,var(--brand)_35%,transparent)]">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--brand)_14%,transparent)]"><Users className="h-5 w-5 text-brand" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{r.name}</p>
                  <p className="text-xs text-white/60">Code {r.code} · {r.focus_min} min</p>
                </div>
                {r.status === "running" && (
                  <span className="flex items-center gap-1.5 rounded-full bg-green-500/15 px-2.5 py-1 text-xs font-semibold text-green-400">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" /> {r.phase === "break" ? "En pause" : "En cours"}
                  </span>
                )}
                <ArrowRight className="h-4 w-4 text-white/50" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
