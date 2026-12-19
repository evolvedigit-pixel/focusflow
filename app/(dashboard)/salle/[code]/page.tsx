"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowLeft, Play, Pause, RotateCcw, Share2, Check, Loader2, LogOut, Users } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import {
  getPeople, joinRoom, leaveRoom, roomControl, secondsLeft, phaseLength, inviteUrl, REACTIONS,
  type Room, type Person, type Presence, type RoomAction,
} from "@/lib/rooms"
import { completeFocusSession } from "@/lib/xp"
import { setSessionSky } from "@/lib/sky-store"
import { setSessionCalm } from "@/lib/calm"

const DURATIONS = [25, 45, 50]
const SUBJECT_KEY = "kz-salle-subject"
type Floating = { id: number; emoji: string; name: string; x: number }

function chime() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    ;[659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.16
      o.connect(g); g.connect(ctx.destination); o.type = "sine"; o.frequency.setValueAtTime(f, t)
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6)
      o.start(t); o.stop(t + 0.65)
    })
  } catch { /* pas de son disponible */ }
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

function Avatar({ name, url, size = 44 }: { name: string; url: string | null; size?: number }) {
  const [broken, setBroken] = useState(false)
  return url && !broken
    ? <img src={url} alt="" onError={() => setBroken(true)} width={size} height={size} className="flex-shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    : <span className="flex flex-shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--brand)_18%,transparent)] font-bold text-brand"
        style={{ width: size, height: size, fontSize: size * 0.4 }}>{(name || "?").charAt(0).toUpperCase()}</span>
}

// Temps de concentration passé dans la salle, gardé par onglet (survit à un rechargement)
type Tally = { cycle: number; sec: number }
const tallyKey = (id: string) => `kz-salle-${id}`
function readTally(id: string): Tally | null {
  try { return JSON.parse(sessionStorage.getItem(tallyKey(id)) ?? "null") } catch { return null }
}
function writeTally(id: string, t: Tally | null) {
  try { t ? sessionStorage.setItem(tallyKey(id), JSON.stringify(t)) : sessionStorage.removeItem(tallyKey(id)) } catch { /* rien */ }
}

export default function SallePage() {
  const { code: rawCode } = useParams<{ code: string }>()
  const code = (rawCode ?? "").toUpperCase()
  const router = useRouter()

  const [state, setState] = useState<"loading" | "ok" | "introuvable" | "complete" | "reseau">("loading")
  const [room, setRoom] = useState<Room | null>(null)
  const [people, setPeople] = useState<Person[]>([])
  const [online, setOnline] = useState<Record<string, Presence>>({})
  const [me, setMe] = useState<Presence | null>(null)
  const [subject, setSubject] = useState("")
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [floating, setFloating] = useState<Floating[]>([])

  const skew = useRef(0)
  const channel = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null)
  const roomRef = useRef<Room | null>(null)
  const meRef = useRef<Presence | null>(null)
  const lastAdvance = useRef<{ ends: string; at: number } | null>(null)
  const lastTick = useRef(Date.now())
  const lastReact = useRef(0)
  const prevPhase = useRef<string | null>(null)

  // Applique un nouvel état de la salle (XP de fin de session, son, etc.)
  const applyRoom = useCallback((r: Room) => {
    const prev = roomRef.current
    if (prev && Date.parse(r.updated_at) < Date.parse(prev.updated_at)) return // événement en retard
    roomRef.current = r
    setRoom(r)

    const t = readTally(r.id)
    if (t) {
      if (t.cycle < r.cycle) {
        // La session de concentration est terminée : on la compte (5 min minimum)
        writeTally(r.id, null)
        const min = Math.round(t.sec / 60)
        if (min >= 5) {
          completeFocusSession("salle", min, meRef.current?.subject || undefined)
            .then(() => window.dispatchEvent(new Event("focusSessionCompleted")))
        }
      } else if (r.status === "idle" && t.cycle === r.cycle) {
        writeTally(r.id, null) // remise à zéro : rien n'est compté
      }
    }

    const phaseKey = `${r.status}:${r.phase}:${r.cycle}`
    if (prevPhase.current && prevPhase.current !== phaseKey && prev?.status === "running" &&
        (r.phase !== prev.phase || r.status === "idle") && r.status !== "paused") chime()
    prevPhase.current = phaseKey
  }, [])

  // Commande du timer ; on en profite pour mesurer le décalage d'horloge avec le serveur
  const control = useCallback(async (action: RoomAction | "sync", opts: { minutes?: number; expected?: string | null } = {}) => {
    const id = roomRef.current?.id
    if (!id) return null
    const t0 = Date.now()
    const r = await roomControl(id, action as RoomAction, opts)
    const t1 = Date.now()
    if (r) {
      skew.current = Date.parse(r.updated_at) - (t0 + t1) / 2
      applyRoom(r)
    }
    return r
  }, [applyRoom])

  // ─── Entrée dans la salle ──────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false
    const supabase = createClient()

    ;(async () => {
      const joined = await joinRoom(code)
      if (cancelled) return
      if (!joined.id) { setState((joined.error as "introuvable" | "complete") ?? "reseau"); return }
      const id = joined.id

      const { data: { user } } = await supabase.auth.getUser()
      if (!user || cancelled) return
      const [{ data: prof }, ppl] = await Promise.all([
        supabase.from("profiles").select("display_name, name, full_name, avatar_url, level").eq("id", user.id).maybeSingle(),
        getPeople(id),
      ])
      if (cancelled) return
      let savedSubject = ""
      try { savedSubject = localStorage.getItem(SUBJECT_KEY) ?? "" } catch { /* rien */ }
      const mine: Presence = {
        user_id: user.id,
        name: prof?.display_name || prof?.name || (prof?.full_name ?? "").split(" ")[0] || "Moi",
        avatar_url: prof?.avatar_url ?? null,
        level: prof?.level ?? 1,
        subject: savedSubject,
        online_at: new Date().toISOString(),
      }
      meRef.current = mine
      setMe(mine); setSubject(savedSubject); setPeople(ppl)

      // État du timer + heure du serveur
      roomRef.current = { id } as Room
      const r = await control("sync")
      if (cancelled) return
      if (!r) { setState("reseau"); return }
      setState("ok")

      const ch = supabase.channel(`salle:${id}`, { config: { presence: { key: user.id }, broadcast: { self: true } } })
      ch.on("postgres_changes", { event: "UPDATE", schema: "public", table: "study_rooms", filter: `id=eq.${id}` },
          payload => applyRoom(payload.new as Room))
        .on("presence", { event: "sync" }, () => {
          const st = ch.presenceState<Presence>()
          const next: Record<string, Presence> = {}
          for (const [k, metas] of Object.entries(st)) if (metas.length) next[k] = metas[metas.length - 1] // la plus récente
          setOnline(next)
        })
        .on("presence", { event: "join" }, () => { getPeople(id).then(p => { if (!cancelled) setPeople(p) }) })
        .on("broadcast", { event: "react" }, ({ payload }) => {
          const f = { id: Math.random(), emoji: String(payload.emoji).slice(0, 4), name: String(payload.name ?? "").slice(0, 20), x: 10 + Math.random() * 80 }
          setFloating(list => [...list.slice(-12), f])
          setTimeout(() => setFloating(list => list.filter(x => x.id !== f.id)), 2600)
        })
        .subscribe(status => { if (status === "SUBSCRIBED") ch.track(meRef.current ?? mine) })
      channel.current = ch
    })()

    return () => {
      cancelled = true
      if (channel.current) { supabase.removeChannel(channel.current); channel.current = null }
      setSessionSky(null); setSessionCalm(false)
    }
  }, [code, control, applyRoom])

  // ─── Horloge locale : affichage, passage de phase, temps compté ────────────
  useEffect(() => {
    const iv = setInterval(() => {
      const t = Date.now()
      const dt = Math.min(2, (t - lastTick.current) / 1000)
      lastTick.current = t
      setNow(t)
      const r = roomRef.current
      if (!r || r.status !== "running" || !r.ends_at) return
      const left = secondsLeft(r, t, skew.current)

      if (r.phase === "focus" && left > 0) {
        const cur = readTally(r.id)
        const base = cur && cur.cycle === r.cycle ? cur.sec : 0
        writeTally(r.id, { cycle: r.cycle, sec: Math.min(r.focus_min * 60, base + dt) })
      }

      // Fin de phase : un des participants prévient le serveur (le serveur ignore les doublons)
      if (left === 0) {
        const la = lastAdvance.current
        if (!la || la.ends !== r.ends_at || t - la.at > 4000) {
          lastAdvance.current = { ends: r.ends_at, at: t }
          const expected = r.ends_at
          setTimeout(() => { if (roomRef.current?.ends_at === expected) control("advance", { expected }) }, Math.random() * 600)
        }
      }
    }, 500)
    return () => clearInterval(iv)
  }, [control])

  // Décor : le soleil suit la session, et le mode calme pendant la concentration
  const left = room ? secondsLeft(room, now, skew.current) : 0
  const total = room ? phaseLength(room) : 1
  const progress = room && room.status !== "idle" ? Math.min(1, Math.max(0, 1 - left / total)) : 0
  useEffect(() => {
    if (!room) return
    setSessionSky(room.status !== "idle" ? { progress } : null)
    setSessionCalm(room.status === "running" && room.phase === "focus")
  }, [room, progress])

  useEffect(() => {
    if (!room) return
    const label = room.status === "idle" ? room.name : `${fmt(left)} · ${room.phase === "break" ? "Pause" : room.name}`
    document.title = `${label} · StudySeal`
    return () => { document.title = "StudySeal" }
  }, [room, left])

  // ─── Actions ───────────────────────────────────────────────────────────────
  async function act(action: RoomAction, minutes?: number) {
    setBusy(true)
    await control(action, { minutes })
    setBusy(false)
  }

  function changeSubject(v: string) {
    setSubject(v)
    try { localStorage.setItem(SUBJECT_KEY, v) } catch { /* rien */ }
  }
  useEffect(() => {
    if (!meRef.current) return
    const h = setTimeout(() => {
      meRef.current = { ...meRef.current!, subject: subject.trim().slice(0, 40) }
      channel.current?.track(meRef.current)
    }, 600)
    return () => clearTimeout(h)
  }, [subject])

  function react(emoji: string) {
    const t = Date.now()
    if (t - lastReact.current < 900 || !channel.current) return
    lastReact.current = t
    channel.current.send({ type: "broadcast", event: "react", payload: { emoji, name: meRef.current?.name ?? "" } })
  }

  async function invite() {
    const url = inviteUrl(code)
    const text = `Viens réviser avec moi sur StudySeal : « ${room?.name ?? "Salle d'étude"} »`
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: "StudySeal", text, url }); return } catch { /* annulé */ }
    }
    try { await navigator.clipboard.writeText(url) } catch { window.prompt("Copie ce lien :", url); return }
    setCopied(true); setTimeout(() => setCopied(false), 2200)
  }

  async function quit() {
    if (!room || !confirm("Quitter cette salle ? Tu pourras la rejoindre à nouveau avec le lien.")) return
    await leaveRoom(room.id)
    router.push("/salle")
  }

  const onlineList = useMemo(() => {
    const list = Object.values(online)
    const myId = me?.user_id
    return list.sort((a, b) => (a.user_id === myId ? -1 : b.user_id === myId ? 1 : a.online_at.localeCompare(b.online_at)))
  }, [online, me])
  const offline = people.filter(p => !online[p.user_id])

  // ─── Rendu ─────────────────────────────────────────────────────────────────
  if (state === "loading") return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>
  if (state !== "ok" || !room) return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 text-center">
      <p className="text-2xl font-bold">{state === "complete" ? "Cette salle est complète" : state === "introuvable" ? "Salle introuvable" : "Connexion impossible"}</p>
      <p className="text-white/65">{state === "complete" ? "30 personnes y sont déjà. Crée ta propre salle !" : state === "introuvable" ? "Le lien est peut-être incomplet, ou la salle a été fermée." : "Vérifie ta connexion, puis recharge la page."}</p>
      <Link href="/salle" className="ss-btn ss-btn-ink mt-2">Mes salles</Link>
    </div>
  )

  const running = room.status === "running"
  const isBreak = room.phase === "break"
  const phaseLabel = room.status === "idle" ? "Prêt à démarrer"
    : room.status === "paused" ? "En pause"
    : isBreak ? `Pause · ${total / 60} min` : "Concentration"
  const focusedCount = running && !isBreak ? onlineList.length : 0

  return (
    <div className="relative mx-auto max-w-4xl space-y-6">
      {/* Réactions qui montent */}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
        <AnimatePresence>
          {floating.map(f => (
            <motion.div key={f.id} className="absolute bottom-28 flex flex-col items-center" style={{ left: `${f.x}%` }}
              initial={{ y: 0, opacity: 0, scale: 0.6 }} animate={{ y: -320, opacity: [0, 1, 1, 0], scale: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 2.4, ease: "easeOut" }}>
              <span className="text-4xl">{f.emoji}</span>
              {f.name && <span className="mt-1 rounded-full bg-panel px-2 py-0.5 text-xs font-semibold backdrop-blur">{f.name}</span>}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-3">
        <Link href="/salle" aria-label="Mes salles" className="rounded-lg p-1.5 text-white/65 hover:bg-white/5 hover:text-white"><ArrowLeft className="h-5 w-5" /></Link>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-seal">Salle d'étude</p>
          <h1 className="truncate font-display text-2xl font-bold tracking-[-0.03em] sm:text-3xl">{room.name}</h1>
          <p className="text-xs text-white/60">Code <span className="font-mono font-semibold tracking-widest text-white/80">{room.code}</span></p>
        </div>
        <button onClick={invite}
          className="kz-cta ss-shine flex min-h-11 flex-shrink-0 items-center gap-2 px-5 text-sm font-semibold">
          {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} {copied ? "Lien copié" : "Inviter"}
        </button>
      </div>

      {/* Timer partagé */}
      <motion.section initial={{ opacity: 0, y: 16, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="ss-dark ss-dark-bg relative isolate overflow-hidden rounded-[2rem] px-4 py-10 text-center shadow-[0_30px_70px_-42px_rgba(0,0,0,.9)] sm:px-8">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="land-blob-a absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#d42f0b]/35 blur-3xl" />
          <div className="land-blob-b absolute -bottom-28 right-[-4rem] h-80 w-80 rounded-full bg-[#ff6a3d]/18 blur-3xl" />
          <div className="land-grain absolute inset-0" />
        </div>
        <p className={`ss-pill mx-auto ${isBreak ? "!text-[#ffd400]" : ""}`}><span aria-hidden className={`h-1.5 w-1.5 rounded-full ${running ? "animate-pulse bg-[#ff6a3d]" : "bg-[#ffd400]"}`} />{phaseLabel}</p>
        <p className="kz-glass-time mt-4 select-none font-display font-extrabold tabular-nums text-[#fff]"
          style={{ fontSize: "clamp(84px,18vw,168px)", lineHeight: 1, letterSpacing: "-0.03em" }}
          role="timer" aria-label={`${Math.ceil(left / 60)} minutes restantes`}>{fmt(left)}</p>
        <div className="mx-auto mt-5 h-1.5 max-w-sm overflow-hidden rounded-full bg-white/[0.08]">
          <div className={`h-full rounded-full transition-[width] duration-500 ${isBreak ? "bg-gold" : "bg-[linear-gradient(90deg,#ffd400,#ff8a2a,#e0380d)]"}`} style={{ width: `${progress * 100}%` }} />
        </div>
        <p className="mt-3 text-sm text-white/70">
          {focusedCount > 1 ? `${focusedCount} personnes concentrées en ce moment`
            : focusedCount === 1 ? "Tu es concentré·e. Invite tes amis pour travailler ensemble"
            : isBreak && running ? "Souffle un peu, la prochaine session démarre ensuite"
            : `Session de ${room.focus_min} min · le timer est le même pour tout le monde`}
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button onClick={() => act("reset")} disabled={busy || room.status === "idle"} aria-label="Remettre à zéro"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-panel text-white/75 hover:text-white disabled:opacity-40">
            <RotateCcw className="h-5 w-5" />
          </button>
          <button onClick={() => act(running ? "pause" : "start")} disabled={busy} aria-label={running ? "Pause" : "Démarrer"}
            className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[linear-gradient(135deg,#ff8a2a,#e0380d_55%,#b8260a)] text-[#fff] shadow-[0_18px_40px_-14px_rgba(212,47,11,.85),inset_0_1px_0_rgba(255,255,255,.25)] transition-transform hover:scale-105 active:scale-95 disabled:opacity-60">
            {!running && <span aria-hidden className="ss-ping pointer-events-none absolute inset-0 rounded-full" />}
            {running ? <Pause className="h-7 w-7" /> : <Play className="ml-0.5 h-7 w-7" />}
          </button>
          <span className="h-12 w-12" aria-hidden />
        </div>

        {room.status === "idle" && (
          <div className="mt-5 inline-flex gap-1 rounded-xl border border-line bg-panel p-1" role="radiogroup" aria-label="Durée d'une session">
            {DURATIONS.map(d => (
              <button key={d} role="radio" aria-checked={room.focus_min === d} disabled={busy} onClick={() => room.focus_min !== d && act("duration", d)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${room.focus_min === d ? "bg-[linear-gradient(135deg,#ff6a2e,#d42f0b)] text-[#fff]" : "text-white/70 hover:text-white"}`}>{d} min</button>
            ))}
          </div>
        )}
      </motion.section>

      {/* Réactions */}
      <div className="flex items-center justify-center gap-2">
        {REACTIONS.map(e => (
          <button key={e} onClick={() => react(e)} aria-label={`Envoyer ${e}`}
            className="ss-card flex h-12 w-12 items-center justify-center !rounded-full text-xl transition-transform hover:-translate-y-1 hover:scale-110 active:scale-95">{e}</button>
        ))}
      </div>

      {/* Qui est là */}
      <section>
        <h2 className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold uppercase tracking-wider text-white/60">
          <span className="h-2 w-2 rounded-full bg-green-400" /> En ligne · {onlineList.length}
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {onlineList.map(p => {
            const mine = p.user_id === me?.user_id
            return (
              <div key={p.user_id} className={`ss-card flex items-center gap-3 p-3 ${mine ? "!border-transparent [background:linear-gradient(var(--surface),var(--surface))_padding-box,linear-gradient(135deg,#ffb02e,#e0380d)_border-box] border-2" : ""}`}>
                <div className="relative">
                  <Avatar name={p.name} url={p.avatar_url} />
                  {running && !isBreak && <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[var(--panel,#fff)] bg-green-400" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}{mine && <span className="font-normal text-white/55"> (toi)</span>}
                    <span className="ml-2 text-xs font-medium text-gold">Niv. {p.level}</span></p>
                  {mine ? (
                    <input value={subject} onChange={e => changeSubject(e.target.value)} maxLength={40}
                      placeholder="Je travaille sur…" aria-label="Sur quoi tu travailles"
                      className="mt-0.5 w-full border-b border-dashed border-line bg-transparent py-0.5 text-sm text-white/85 placeholder:text-white/50 focus:border-brand focus:outline-none" />
                  ) : (
                    <p className="truncate text-sm text-white/65">{p.subject || (running && !isBreak ? "Concentré·e" : "Présent·e")}</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
        {onlineList.length <= 1 && (
          <button onClick={invite} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line p-4 text-sm font-semibold text-white/70 hover:text-white">
            <Users className="h-4 w-4" /> Personne d'autre pour l'instant. Envoie le lien à tes amis
          </button>
        )}
      </section>

      {offline.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-sm font-semibold uppercase tracking-wider text-white/60">Membres hors ligne · {offline.length}</h2>
          <div className="flex flex-wrap gap-2">
            {offline.map(p => (
              <span key={p.user_id} className="flex items-center gap-2 rounded-full border border-line bg-panel py-1 pl-1 pr-3 text-sm text-white/70">
                <Avatar name={p.name} url={p.avatar_url} size={26} /> {p.name}
              </span>
            ))}
          </div>
        </section>
      )}

      <p className="text-center text-xs text-white/55">Chaque session de concentration de 5 min ou plus te rapporte de l'XP, comme en Focus.</p>
      <div className="flex justify-center pb-4">
        <button onClick={quit} className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white/60 hover:bg-white/5 hover:text-red-400">
          <LogOut className="h-4 w-4" /> Quitter la salle
        </button>
      </div>
    </div>
  )
}
