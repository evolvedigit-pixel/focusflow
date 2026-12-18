"use client"

// Page d'accueil Kanzen v2 : « Carnet ».
// Papier quadrillé, encre, vert mousse. L'appli est montrée en vrai (HTML vivant), jamais en capture.

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import {
  ArrowRight, ArrowUpRight, CalendarDays, Coins, Users, Flame, BarChart3, Plus, Minus, Check,
  Pause, Volume2, Menu, X,
} from "lucide-react"
import { Logo } from "@/components/logo"
import { TownDemo } from "@/components/town-demo"
import { HeroGarden } from "@/components/hero-garden"
import { coinsFor } from "@/lib/town"

// ── Contenu ──────────────────────────────────────────────────────────────────
const faqs = [
  { q: "Comment je gagne des pièces ?", a: "Chaque session de focus terminée en rapporte : 10 pièces pour 10 minutes, 30 pour 25 minutes, 75 pour 50 minutes, 180 pour 90 minutes. Plus la session est longue, plus le bonus grimpe." },
  { q: "Et si je quitte l'onglet pendant une session ?", a: "Le minuteur continue, mais la session compte comme distraite : tu gagnes deux fois moins de pièces. Reste sur Kanzen et ton jardin pousse deux fois plus vite." },
  { q: "C'est quoi la méthode Pomodoro ?", a: "Tu travailles par blocs de concentration (25 minutes par défaut) séparés de courtes pauses. Kanzen enchaîne les pauses tout seul, tu n'as qu'à lancer." },
  { q: "Mes données sont-elles privées ?", a: "Tes tâches, ton journal et tes habitudes ne sont visibles que par toi. Tu choisis dans les paramètres si ton pseudo apparaît au classement." },
  { q: "Il y a de l'IA dans Kanzen ?", a: "Non. Personne ne révise à ta place. Kanzen te donne un cadre, le travail reste le tien." },
  { q: "Ça marche sur téléphone ?", a: "Oui. Kanzen tourne dans le navigateur de ton téléphone, de ta tablette et de ton ordinateur, et s'installe sur l'écran d'accueil comme une appli." },
]

const MANIFESTE = "Pas d'IA qui révise à ta place. Pas de fil infini. Un minuteur, tes matières, et un jardin qui garde la trace de chaque minute passée à travailler."

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6"
const h2 = "font-display text-[clamp(2rem,4.2vw,3.25rem)] font-bold leading-[1.05] text-ink"
const eyebrow = "mb-4 text-sm font-bold uppercase tracking-[0.14em] text-brand"
const btnPrimary = "kz-btn inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 font-bold text-on-brand hover:bg-brand-hover"
const btnGhost = "kz-btn inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-6 font-bold text-ink hover:border-ink"

// ── Fragments de l'appli, en HTML vivant ─────────────────────────────────────
function useCountdown(start: number, total: number) {
  const [left, setLeft] = useState(start)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const id = setInterval(() => setLeft(l => (l <= 1 ? total : l - 1)), 1000)
    return () => clearInterval(id)
  }, [total])
  return left
}
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`

/** La fenêtre de l'appli : un minuteur en cours à gauche, le jardin à droite */
function AppFrame() {
  const TOTAL = 50 * 60
  const left = useCountdown(31 * 60 + 12, TOTAL)
  const done = 1 - left / TOTAL
  return (
    <div className="overflow-hidden rounded-2xl border border-line-strong bg-surface shadow-[var(--shadow)]">
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <Logo size={20} textClassName="text-sm" />
        <div className="flex items-center gap-1.5 rounded-full bg-gold-soft px-2.5 py-1 text-xs font-bold text-gold">
          <Coins className="h-3.5 w-3.5" /> 1 240
        </div>
      </div>
      <div className="grid md:grid-cols-[0.9fr_1.1fr]">
        <div className="flex flex-col justify-between gap-6 border-b border-line p-5 md:border-b-0 md:border-r">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-2">Session en cours</p>
            <p className="mt-1 font-display text-lg font-bold text-ink">Maths · Suites numériques</p>
          </div>
          <div>
            <p className="kz-glass-time font-display text-[clamp(3.5rem,7vw,5rem)] font-bold leading-none">{mmss(left)}</p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear" style={{ width: `${done * 100}%` }} />
            </div>
            <div className="mt-2 flex justify-between gap-3 text-xs text-ink-2">
              <span>Bloc de 50 min</span>
              <span className="font-bold text-gold">+{coinsFor(50)} pièces à la fin</span>
            </div>
          </div>
          <div className="flex items-center gap-2" aria-hidden>
            <span className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-brand text-sm font-bold text-on-brand"><Pause className="h-4 w-4" /> Pause</span>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink-2"><Volume2 className="h-4 w-4" /></span>
          </div>
        </div>
        <div className="relative bg-surface-2">
          <HeroGarden className="block h-auto w-full" />
          <p className="absolute bottom-3 left-3 rounded-full border border-line bg-surface px-3 py-1 text-xs font-bold text-ink">
            Prochain achat : <span className="text-gold">Érable rouge · 70</span>
          </p>
        </div>
      </div>
    </div>
  )
}

function SubjectChips() {
  const [on, setOn] = useState("Maths")
  const [dur, setDur] = useState(50)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {["Maths", "Philo", "Anglais", "SVT"].map(s => (
          <button key={s} onClick={() => setOn(s)} aria-pressed={on === s}
            className={`kz-btn min-h-11 rounded-lg border px-3 text-sm font-bold ${on === s ? "border-brand bg-brand-soft text-brand" : "border-line text-ink-2 hover:border-line-strong"}`}>{s}</button>
        ))}
      </div>
      <div className="flex gap-2">
        {[25, 50, 90].map(m => (
          <button key={m} onClick={() => setDur(m)} aria-pressed={dur === m}
            className={`kz-btn min-h-11 flex-1 rounded-lg border text-sm font-bold ${dur === m ? "border-ink bg-ink text-[var(--paper)]" : "border-line text-ink-2 hover:border-line-strong"}`}>{m} min</button>
        ))}
      </div>
      <p className="text-sm text-ink-2">{on}, {dur} minutes : <b className="text-gold">{coinsFor(dur)} pièces</b> si tu tiens jusqu'au bout.</p>
    </div>
  )
}

function MiniTimer() {
  const left = useCountdown(18 * 60 + 40, 25 * 60)
  return (
    <div>
      <p className="kz-glass-time font-display text-6xl font-bold leading-none">{mmss(left)}</p>
      <div className="mt-4 flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-sm text-ink-2">
        <span className="h-2 w-2 flex-shrink-0 rounded-full bg-gold" />
        Onglet quitté : la session compte moitié moins.
      </div>
    </div>
  )
}

function RewardTable() {
  return (
    <table className="w-full text-left text-sm">
      <tbody>
        {[10, 25, 50, 90].map(m => (
          <tr key={m} className="border-b border-line last:border-0">
            <td className="py-2.5 font-bold text-ink">{m} min</td>
            <td className="py-2.5 text-right font-bold tabular-nums text-gold">{coinsFor(m)} pièces</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ExamCard() {
  const rows: [string, string, number][] = [["Partiel de maths", "J-12", 64], ["Oral d'anglais", "J-19", 40], ["Bac de philo", "J-41", 18]]
  return (
    <ul className="space-y-2">
      {rows.map(([n, j, p]) => (
        <li key={n} className="rounded-lg border border-line bg-surface p-3">
          <div className="flex items-center justify-between text-sm"><b className="text-ink">{n}</b><span className="font-bold tabular-nums text-brand">{j}</span></div>
          <div className="mt-2 h-1 rounded-full bg-muted"><div className="h-full rounded-full bg-brand" style={{ width: `${p}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

function RoomCard() {
  return (
    <div>
      <div className="flex -space-x-2">
        {["L", "S", "N", "A"].map((c, i) => (
          <span key={c} className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-surface text-sm font-bold ${i < 3 ? "bg-brand text-on-brand" : "bg-muted text-ink-2"}`}>{c}</span>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-2"><b className="text-ink">3 en focus</b> · fin du bloc dans 12 min</p>
      <p className="mt-1 font-mono text-xs text-ink-2">Code de la salle : KZ7Q2</p>
    </div>
  )
}

function StreakCard() {
  const days = ["L", "M", "M", "J", "V", "S", "D"]
  const state = [1, 1, 1, 2, 1, 1, 0] // 1 = travaillé, 2 = jour de repos, 0 = aujourd'hui
  return (
    <div>
      <div className="flex gap-1.5">
        {days.map((d, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
            <span className={`flex aspect-square w-full items-center justify-center rounded-md text-xs font-bold ${state[i] === 1 ? "bg-brand text-on-brand" : state[i] === 2 ? "border border-dashed border-line-strong text-ink-2" : "border-2 border-brand text-brand"}`}>
              {state[i] === 1 ? <Check className="h-3.5 w-3.5" /> : state[i] === 2 ? "–" : "?"}
            </span>
            <span className="text-[11px] text-ink-2">{d}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-2"><b className="text-ink">Série de 23 jours</b>, jours de repos compris.</p>
    </div>
  )
}

function YearCard() {
  // Une année de travail d'exemple, toujours la même (pas de hasard au rendu)
  const cells = Array.from({ length: 7 * 18 }, (_, i) => {
    const r = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1)
    return r > 0.82 ? 4 : r > 0.6 ? 3 : r > 0.38 ? 2 : r > 0.2 ? 1 : 0
  })
  const tone = ["bg-muted", "bg-brand/25", "bg-brand/50", "bg-brand/75", "bg-brand"]
  return (
    <div>
      <div className="grid grid-flow-col grid-rows-7 gap-[3px]">
        {cells.map((c, i) => <span key={i} className={`aspect-square rounded-[2px] ${tone[c]}`} />)}
      </div>
      <p className="mt-3 text-sm text-ink-2">Ta meilleure heure : <b className="text-ink">entre 9 h et 10 h</b></p>
    </div>
  )
}

/** Le manifeste : les mots s'encrent au fil de la lecture, dans sa propre section */
function Manifeste() {
  const ref = useRef<HTMLParagraphElement>(null)
  const [p, setP] = useState(1)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const el = ref.current
    if (!el) return
    const onScroll = () => {
      const r = el.getBoundingClientRect(), vh = window.innerHeight
      const t = (vh * 0.85 - r.top) / (r.height + vh * 0.35)
      setP(Math.min(1, Math.max(0, t)))
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  const words = MANIFESTE.split(" ")
  return (
    <p ref={ref} className="font-display text-[clamp(1.9rem,4.6vw,3.6rem)] font-bold leading-[1.12] tracking-tight">
      {words.map((w, i) => (
        <span key={i} className="transition-colors duration-300" style={{ color: i / words.length < p ? "var(--ink)" : "color-mix(in srgb, var(--ink) 22%, transparent)" }}>
          {w}{" "}
        </span>
      ))}
    </p>
  )
}

function Nav() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
    document.addEventListener("keydown", onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev }
  }, [open])
  const links = [["#methode", "La méthode"], ["#jardin", "Le jardin"], ["#outils", "Les outils"], ["#faq", "Questions"]]
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-[color-mix(in_srgb,var(--paper)_92%,transparent)] backdrop-blur">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:font-bold">Aller au contenu</a>
      <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
        <Link href="/" aria-label="Kanzen, accueil" className="kz-btn inline-flex min-h-11 items-center"><Logo size={30} /></Link>
        <nav aria-label="Principal" className="hidden items-center gap-7 text-sm font-bold text-ink-2 md:flex">
          {links.map(([h, l]) => <a key={h} href={h} className="kz-link py-2 hover:text-ink">{l}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="kz-link hidden px-2 py-2 text-sm font-bold text-ink-2 hover:text-ink sm:block">Se connecter</Link>
          <Link href="/signup" className={`${btnPrimary} !h-10 px-4 text-sm`}>Créer mon compte</Link>
          <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="menu-mobile" aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            className="kz-btn inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line text-ink md:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div id="menu-mobile" className="fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col gap-1 overflow-y-auto bg-[var(--paper)] px-4 py-6 md:hidden">
          {links.map(([h, l]) => (
            <a key={h} href={h} onClick={() => setOpen(false)} className="flex min-h-14 items-center border-b border-line font-display text-2xl font-bold text-ink">{l}</a>
          ))}
          <div className="mt-6 grid gap-3">
            <Link href="/signup" className={btnPrimary}>Créer mon compte <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/login" className={btnGhost}>Se connecter</Link>
          </div>
        </div>
      )}
    </header>
  )
}

function Card({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <article className="kz-lift flex flex-col justify-between gap-6 rounded-2xl border border-line bg-surface p-6">
      <div>
        <h3 className="font-display text-xl font-bold text-ink">{title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{text}</p>
      </div>
      {children}
    </article>
  )
}

const step = "flex flex-col gap-6 rounded-2xl border border-line bg-surface p-6"

// ── Page ─────────────────────────────────────────────────────────────────────
export function Landing() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  return (
    <div className="min-h-screen text-ink">
      <Nav />

      <main id="contenu" tabIndex={-1} className="outline-none">
        {/* ── HÉROS ── */}
        <section className="flex min-h-[calc(100svh-4rem)] items-center py-12 lg:py-16">
          <div className={`${wrap} grid items-center gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-12`}>
            <div data-enter>
              <p className={eyebrow}>L'app de révision des lycéens et étudiants</p>
              <h1 className="font-display text-[clamp(2.5rem,5.2vw,4.25rem)] font-extrabold leading-[1] tracking-[-0.035em] text-ink">
                Révise 50&nbsp;minutes.<br /><span className="text-brand">Plante un&nbsp;érable.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-2">
                Lance un minuteur, termine ta session, dépense tes pièces dans ton jardin. 50 minutes de focus rapportent {coinsFor(50)} pièces : assez pour un érable rouge.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/signup" className={btnPrimary}>Créer mon compte <ArrowRight className="h-4 w-4" /></Link>
                <a href="#methode" className={btnGhost}>Voir la méthode</a>
              </div>
              <p className="mt-5 text-sm text-ink-2">Sans carte bancaire · Ordinateur et téléphone</p>
            </div>
            <div data-enter className="min-w-0"><div><AppFrame /></div></div>
          </div>
        </section>

        {/* ── LA MÉTHODE ── */}
        <section id="methode" className="scroll-mt-16 border-t border-line py-20 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-24">
          <div className={wrap}>
            <div className="max-w-2xl">
              <p className={eyebrow}>La méthode</p>
              <h2 className={h2}>Trois gestes, tous les jours.</h2>
              <p className="mt-4 text-lg text-ink-2">Un minuteur pomodoro, des pauses qui s'enchaînent seules et une récompense que tu vois pousser.</p>
            </div>
            <ol className="mt-12 grid gap-4 md:grid-cols-3">
              <li className={step}>
                <div>
                  <span className="font-mono text-sm font-bold text-brand">01</span>
                  <h3 className="mt-2 font-display text-xl font-bold">Choisis ta matière et ta durée</h3>
                </div>
                <SubjectChips />
              </li>
              <li className={step}>
                <div>
                  <span className="font-mono text-sm font-bold text-brand">02</span>
                  <h3 className="mt-2 font-display text-xl font-bold">Reste sur ta session</h3>
                </div>
                <MiniTimer />
              </li>
              <li className={step}>
                <div>
                  <span className="font-mono text-sm font-bold text-brand">03</span>
                  <h3 className="mt-2 font-display text-xl font-bold">Encaisse tes pièces</h3>
                </div>
                <RewardTable />
              </li>
            </ol>
          </div>
        </section>

        {/* ── LE JARDIN ── */}
        <section id="jardin" className="scroll-mt-16 border-t border-line bg-surface-2 py-20 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-24">
          <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[0.8fr_1.2fr]`}>
            <div>
              <p className={eyebrow}>Le jardin</p>
              <h2 className={h2}>Chaque minute devient un objet que tu poses.</h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-2">
                Plus de 30 éléments, du rocher à 15 pièces au château à 2 500. Tu les places où tu veux, et tes amis peuvent venir visiter. Essaie à côté : fais une session, achète, pose.
              </p>
            </div>
            <div className="min-w-0"><TownDemo /></div>
          </div>
        </section>

        {/* ── LES OUTILS ── */}
        <section id="outils" className="scroll-mt-16 border-t border-line py-20 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-24">
          <div className={wrap}>
            <div className="max-w-2xl">
              <p className={eyebrow}>Les outils</p>
              <h2 className={h2}>Tout ce qu'il faut pour tenir jusqu'à l'examen.</h2>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card title="Planning d'examens" text="Bac, partiels ou contrôle : la date devient des sessions courtes jusqu'au jour J."><ExamCard /></Card>
              <Card title="Salle d'étude" text="Un code, tes amis, le même minuteur pour tout le monde."><RoomCard /></Card>
              <Card title="Habitudes et série" text="Des jours de repos prévus, pour que la série tienne des mois."><StreakCard /></Card>
              <Card title="Analyse" text="Ton année case par case et tes meilleures heures."><YearCard /></Card>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-ink-2">
              {([[CalendarDays, "Planning de la semaine"], [Users, "Classement entre amis"], [Flame, "Quêtes du jour"], [BarChart3, "Temps par matière"]] as const).map(([Icon, t]) => (
                <li key={t} className="flex items-center gap-2"><Icon className="h-4 w-4 text-brand" />{t}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── MANIFESTE ── */}
        <section aria-label="Notre parti pris" className="flex min-h-[calc(100svh-4rem)] items-center border-t border-line bg-surface py-20">
          <div className={wrap}>
            <div className="max-w-4xl"><Manifeste /></div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className="scroll-mt-16 border-t border-line py-20 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-24">
          <div className={`${wrap} grid gap-10 lg:grid-cols-[0.8fr_1.2fr]`}>
            <div>
              <p className={eyebrow}>Questions</p>
              <h2 className={h2}>Ce qu'on nous demande avant de commencer.</h2>
            </div>
            <div className="border-t border-line">
              {faqs.map((f, i) => {
                const open = openFaq === i
                return (
                  <div key={f.q} className="border-b border-line">
                    <h3>
                      <button onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} aria-controls={`faq-${i}`}
                        className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left font-display text-lg font-bold text-ink hover:text-brand">
                        {f.q}
                        {open ? <Minus className="h-5 w-5 flex-shrink-0" /> : <Plus className="h-5 w-5 flex-shrink-0" />}
                      </button>
                    </h3>
                    <div id={`faq-${i}`} hidden={!open} className="pb-5 pr-8 leading-relaxed text-ink-2">{f.a}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── APPEL FINAL ── */}
        <section className="border-t border-line bg-brand py-20 text-on-brand lg:py-28">
          <div className={`${wrap} flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end`}>
            <h2 className="max-w-3xl font-display text-[clamp(2.4rem,6vw,4.75rem)] font-extrabold leading-[0.98] tracking-[-0.03em]">
              Ta première session dure 25 minutes.
            </h2>
            <Link href="/signup" className="kz-btn inline-flex h-14 flex-shrink-0 items-center gap-2 rounded-xl bg-[var(--on-brand)] px-7 font-bold text-brand">
              Créer mon compte <ArrowUpRight className="h-5 w-5" />
            </Link>
          </div>
        </section>
      </main>

      {/* Données structurées pour Google : l'application + la FAQ */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        { "@context": "https://schema.org", "@type": "WebApplication", name: "Kanzen", applicationCategory: "EducationalApplication",
          operatingSystem: "Web", inLanguage: "fr", description: "App de révision pour lycéens et étudiants : minuteur pomodoro, planning d'examens, salle d'étude et un jardin qui pousse à chaque session terminée." },
        { "@context": "https://schema.org", "@type": "FAQPage",
          mainEntity: faqs.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
      ]) }} />

      <footer className="border-t border-line py-12">
        <div className={`${wrap} grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]`}>
          <div>
            <Logo size={28} textClassName="text-base" />
            <p className="mt-3 max-w-xs text-sm text-ink-2">L'app de révision où chaque session fait pousser ton jardin.</p>
          </div>
          <nav aria-label="Produit" className="flex flex-col text-sm font-bold text-ink-2">
            <a href="#methode" className="inline-flex min-h-11 items-center hover:text-ink">La méthode</a>
            <a href="#jardin" className="inline-flex min-h-11 items-center hover:text-ink">Le jardin</a>
            <a href="#outils" className="inline-flex min-h-11 items-center hover:text-ink">Les outils</a>
            <Link href="/login" className="inline-flex min-h-11 items-center hover:text-ink">Se connecter</Link>
          </nav>
          <nav aria-label="Informations légales" className="flex flex-col text-sm font-bold text-ink-2">
            <Link href="/mentions-legales" className="inline-flex min-h-11 items-center hover:text-ink">Mentions légales</Link>
            <Link href="/confidentialite" className="inline-flex min-h-11 items-center hover:text-ink">Confidentialité</Link>
            <Link href="/conditions" className="inline-flex min-h-11 items-center hover:text-ink">Conditions d'utilisation</Link>
          </nav>
        </div>
        <p className={`${wrap} mt-10 text-sm text-ink-2`}>© {new Date().getFullYear()} Kanzen</p>
      </footer>
    </div>
  )
}
