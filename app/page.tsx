"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import {
  ArrowRight, Timer, Trophy, BarChart3, Zap, Target, Flame, BookOpen,
  CheckSquare, Calendar, ChevronDown, Check, GraduationCap, Lightbulb, Flower2, Coins,
} from "lucide-react"
import { Logo } from "@/components/logo"
import { SkyBackdrop } from "@/components/sky-backdrop"
import { TownDemo } from "@/components/town-demo"
import { HeroGarden } from "@/components/hero-garden"

// ── Contenu ──────────────────────────────────────────────────────────────────
const highlights = [
  {
    icon: Timer, tag: "Focus", color: "var(--brand)",
    title: "Un timer qui te tient",
    text: "Pomodoro, travail profond ou durée libre, en plein écran avec des sons d'ambiance. Les pauses s'enchaînent toutes seules et le timer reste exact même si tu changes d'onglet.",
    points: ["Choix de la matière avant chaque session", "Pauses automatiques", "Mode plein écran immersif"],
    img: "/landing/focus.jpg", alt: "Le timer Alchimie de Kanzen pendant une session Pomodoro de maths, devant le mont Fuji",
  },
  {
    icon: Flower2, tag: "Ton jardin", color: "var(--brand)",
    title: "Construis ton jardin japonais",
    text: "Chaque session de focus te rapporte des pièces, et plus elle est longue, plus le bonus est grand. Avec tes pièces, achète cerisiers, ponts rouges, lanternes, maisons, temples ou pagodes, et place-les où tu veux. Essaie ici :",
    points: ["Plus de 30 éléments japonais", "Une session de 90 min rapporte le double", "Visite le jardin de tes amis"],
    img: "", alt: "",
  },
  {
    icon: Zap, tag: "Motivation", color: "var(--gold)",
    title: "De l'XP pour chaque effort",
    text: "Sessions, tâches, habitudes, journal : tout rapporte de l'XP. Trois quêtes par jour te donnent un objectif clair, et ta série de jours multiplie tes gains jusqu'à ×1,5.",
    points: ["Quêtes du jour", "Niveaux et classement", "Bonus de série"],
    img: "/landing/dashboard.jpg", alt: "La page Aujourd'hui avec le plan du jour et les quêtes",
  },
  {
    icon: BarChart3, tag: "Progression", color: "var(--brand)",
    title: "Tes progrès, enfin visibles",
    text: "Ton année de travail case par case, ta meilleure heure pour te concentrer, ton temps par matière et ton objectif de la semaine.",
    points: ["Calendrier de l'année", "Temps par matière", "Comparaison avec la semaine passée"],
    img: "/landing/analytics.jpg", alt: "La page Analyse avec le calendrier d'activité de l'année",
  },
]

const features = [
  { icon: CheckSquare, title: "Tâches et routine" },
  { icon: Calendar, title: "Planning de la semaine" },
  { icon: Flame, title: "Habitudes" },
  { icon: Target, title: "Objectifs par étapes" },
  { icon: BookOpen, title: "Journal" },
  { icon: Trophy, title: "Classement" },
]

const useCases = [
  { icon: GraduationCap, title: "Partiels & examens", text: "Ajoute ta date d'examen, découpe chaque matière en sessions courtes et suis le compte à rebours jusqu'au jour J." },
  { icon: BookOpen, title: "Bac, concours & prépa", text: "Tiens le rythme sur des mois grâce aux séries de jours et aux habitudes : la régularité bat les nuits blanches." },
  { icon: Lightbulb, title: "Projets & mémoire", text: "Transforme un gros projet en tâches concrètes, note ce que tu apprends dans ton journal et avance sans procrastiner." },
]

const faqs = [
  { q: "Kanzen est-il vraiment gratuit ?", a: "Oui. Toutes les fonctionnalités sont gratuites, sans carte bancaire ni période d'essai." },
  { q: "C'est quoi la méthode Pomodoro ?", a: "Tu travailles en blocs de concentration (25 minutes par défaut) séparés de courtes pauses. C'est une méthode simple et reconnue pour rester concentré plus longtemps sans t'épuiser." },
  { q: "Comment je gagne de l'XP ?", a: "Chaque session de focus, tâche terminée, habitude cochée et quête du jour te rapporte de l'XP. Tu montes en niveau et tu peux te comparer aux autres dans le classement." },
  { q: "Mes données sont-elles privées ?", a: "Tes tâches, ton journal et tes habitudes ne sont visibles que par toi. Seuls ton pseudo et ton XP apparaissent dans le classement." },
  { q: "Ça marche sur téléphone ?", a: "Oui, Kanzen fonctionne dans le navigateur de ton téléphone, de ta tablette et de ton ordinateur." },
]

// ── Petits composants ────────────────────────────────────────────────────────
function LiveTimer() {
  const TOTAL = 25 * 60
  const [left, setLeft] = useState(18 * 60 + 42)
  useEffect(() => {
    const id = setInterval(() => setLeft(l => (l <= 1 ? TOTAL : l - 1)), 1000)
    return () => clearInterval(id)
  }, [TOTAL])
  // Même style que le timer « Alchimie » : arc pointillé, soleil qui avance, chiffres creusés
  const progress = 1 - left / TOTAL
  const angle = Math.PI * (1 - progress)
  const sx = 60 + 50 * Math.cos(angle), sy = 58 - 50 * Math.sin(angle)
  const time = `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`
  return (
    <div className="relative w-[150px]">
      <svg width="150" height="70" viewBox="0 0 120 64" className="absolute inset-x-0 top-0" aria-hidden>
        <path d="M10 58 A50 50 0 0 1 110 58" fill="none" strokeDasharray="1.5 4" strokeLinecap="round"
          style={{ stroke: "color-mix(in srgb, var(--color-white) 35%, transparent)" }} strokeWidth="1.5" />
        <circle cx={sx} cy={sy} r="9" fill="var(--gold)" opacity="0.25" />
        <circle cx={sx} cy={sy} r="4.5" fill="var(--gold)" />
      </svg>
      <div className="relative pt-7 text-center">
        <div className="text-4xl font-bold tabular-nums leading-none"
          style={{ fontFamily: "var(--font-display)", color: "transparent", WebkitTextStroke: "1px color-mix(in srgb, var(--color-white) 75%, transparent)",
            backgroundImage: "linear-gradient(180deg, color-mix(in srgb, var(--color-white) 55%, transparent), color-mix(in srgb, var(--brand) 35%, transparent))",
            WebkitBackgroundClip: "text", backgroundClip: "text" }}>
          {time}
        </div>
        <div className="mt-1.5 text-xs text-white/70">Pomodoro · <span className="font-semibold text-brand">Maths</span></div>
      </div>
    </div>
  )
}

function BrowserFrame({ src, alt, priority = false }: { src: string; alt: string; priority?: boolean }) {
  // Deux captures par écran : l'app en journée et le soir, affichées selon l'ambiance du visiteur
  const day = src.replace(".jpg", "-day.jpg"), night = src.replace(".jpg", "-night.jpg")
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_30px_80px_rgba(60,20,50,0.35)]">
      <div className="flex items-center gap-1.5 border-b border-line px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={day} alt={alt} width={1440} height={900} loading={priority ? "eager" : "lazy"} className="kz-day block h-auto w-full" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={night} alt={alt} width={1440} height={900} loading={priority ? "eager" : "lazy"} className="kz-night block h-auto w-full" />
    </div>
  )
}

function StickyMobileCta() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 520)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  return (
    <div className={`fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.08] bg-black/70 p-3 backdrop-blur-xl transition-transform duration-300 sm:hidden ${show ? "translate-y-0" : "translate-y-full"}`}
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
      <Link href="/signup" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-bold text-on-brand">
        Commencer gratuitement <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  )
}

const h2 = "text-3xl font-black tracking-tight text-white sm:text-4xl"
const sora = { fontFamily: "var(--font-display)" }

// ── Page ─────────────────────────────────────────────────────────────────────
export default function LandingPage() {
  return (
    <div className="relative isolate min-h-screen overflow-hidden" style={{ background: "var(--background)" }}>
      <SkyBackdrop className="absolute inset-x-0 top-0 h-[100svh] min-h-[720px]" />

      {/* ── MENU ── */}
      <nav className="fixed left-0 right-0 top-0 z-50 border-b border-white/[0.06] bg-black/40 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link href="/" aria-label="Kanzen, accueil"><Logo size={34} /></Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden text-sm text-white/60 transition-colors hover:text-white sm:block">Se connecter</Link>
            <Link href="/signup" className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-on-brand hover:bg-brand-hover">
              <span className="sm:hidden">Commencer</span>
              <span className="hidden sm:inline">Commencer gratuitement</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HÉROS ── */}
      <section className="relative px-5 pb-16 pt-32 sm:pt-40">
        <div className="mx-auto max-w-6xl">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-3xl text-center">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-4 py-1.5 text-sm text-white/70">
              <GraduationCap className="h-4 w-4 text-brand" /> L'app de révision gamifiée pour étudiants
            </p>
            <h1 className="font-black tracking-tight text-white" style={{ ...sora, fontSize: "clamp(40px,6.5vw,80px)", lineHeight: 1.02, letterSpacing: "-2px" }}>
              Révise mieux,<br /><span className="text-brand">pas plus.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/60">
              Des sessions de focus courtes, un jardin japonais à construire avec chaque session et tes progrès sous les yeux. Pour que réviser devienne une habitude, pas une corvée.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/signup">
                <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  className="flex h-14 items-center gap-2 rounded-2xl bg-brand px-8 text-base font-bold text-on-brand shadow-[0_10px_40px_color-mix(in srgb, var(--brand) 45%, transparent)] hover:bg-brand-hover">
                  Commencer gratuitement <ArrowRight className="h-5 w-5" />
                </motion.span>
              </Link>
              <a href="#fonctionnalites" className="flex h-14 items-center rounded-2xl px-6 text-base font-medium text-white/70 hover:text-white">
                Voir l'app en action ↓
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-white/50">
              {["Gratuit", "Sans carte bancaire", "Sur ordi et téléphone"].map(t => (
                <li key={t} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-green-400" />{t}</li>
              ))}
            </ul>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.7 }}
            className="relative mx-auto mt-14 max-w-4xl">
            <HeroGarden />
            <div className="absolute -bottom-6 -left-2 rounded-2xl border border-white/[0.1] bg-surface/95 p-4 shadow-2xl backdrop-blur-xl sm:-left-8">
              <LiveTimer />
            </div>
            <div className="absolute -right-2 -top-5 flex items-center gap-2 rounded-2xl border border-amber-300/25 bg-surface/95 px-4 py-3 text-sm font-bold text-gold shadow-2xl sm:-right-6">
              <Coins className="h-4 w-4" /> +75 pièces · 50 min de focus
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── FONCTIONNALITÉS (alternées, parcours en Z) ── */}
      <section id="fonctionnalites" className="relative scroll-mt-20 px-5 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-24">
          {highlights.map((f, i) => (
            <div key={f.title} className="reveal grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className={i % 2 === 1 ? "min-w-0 lg:order-2" : "min-w-0"}>
                <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold" style={{ color: f.color }}>
                  <f.icon className="h-4 w-4" /> {f.tag}
                </p>
                <h2 className={h2} style={sora}>{f.title}</h2>
                <p className="mt-4 text-lg leading-relaxed text-white/60">{f.text}</p>
                <ul className="mt-6 space-y-2.5">
                  {f.points.map(p => (
                    <li key={p} className="flex items-center gap-3 text-white/80">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.06]"><Check className="h-3.5 w-3.5" style={{ color: f.color }} /></span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={i % 2 === 1 ? "min-w-0 lg:order-1" : "min-w-0"}>
                {f.img ? <BrowserFrame src={f.img} alt={f.alt} /> : <TownDemo />}
              </div>
            </div>
          ))}

          <div className="reveal text-center">
            <p className="mb-4 text-sm text-white/50">Et aussi</p>
            <div className="flex flex-wrap justify-center gap-2">
              {features.map(f => (
                <span key={f.title} className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm text-white/70">
                  <f.icon className="h-4 w-4 text-violet-300" /> {f.title}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── POUR LES ÉTUDIANTS ── */}
      <section className="relative px-5 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="reveal mb-10 text-center">
            <h2 className={h2} style={sora}>Pensé pour tes <span className="text-orange-300">révisions</span></h2>
            <p className="mx-auto mt-4 max-w-xl text-white/60">Que tu prépares tes partiels, le bac ou un concours, Kanzen t'aide à travailler régulièrement.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {useCases.map(u => (
              <div key={u.title} className="reveal rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6">
                <u.icon className="mb-4 h-8 w-8 text-brand" />
                <h3 className="mb-2 font-bold text-white">{u.title}</h3>
                <p className="text-sm leading-relaxed text-white/60">{u.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="relative scroll-mt-20 px-5 py-14 sm:py-16">
        <div className="mx-auto max-w-3xl">
          <h2 className={`reveal mb-10 text-center ${h2}`} style={sora}>Questions fréquentes</h2>
          <div className="space-y-3">
            {faqs.map(f => (
              <details key={f.q} className="reveal group rounded-2xl border border-white/[0.08] bg-white/[0.03] px-6 py-4 open:bg-white/[0.05]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="h-5 w-5 flex-shrink-0 text-white/65 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-white/60">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── APPEL FINAL ── */}
      <section className="relative px-5 pb-20 pt-14 sm:pb-24 sm:pt-16">
        <div className="reveal mx-auto max-w-3xl rounded-3xl border border-violet-400/20 px-6 py-10 text-center sm:p-14"
          style={{ background: "radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--brand) 25%, transparent), color-mix(in srgb, var(--color-white) 2%, transparent) 70%)" }}>
          <h2 className={h2} style={sora}>Ta prochaine session commence maintenant.</h2>
          <p className="mx-auto mt-4 max-w-lg text-white/60">Crée ton compte en 30 secondes, choisis tes matières et lance 10 minutes de focus.</p>
          <Link href="/signup" className="mt-8 inline-flex h-14 items-center gap-2 whitespace-nowrap rounded-2xl bg-brand px-7 font-bold text-on-brand shadow-[0_10px_40px_color-mix(in srgb, var(--brand) 45%, transparent)] hover:bg-brand-hover">
            Commencer gratuitement <ArrowRight className="h-5 w-5" />
          </Link>
          <p className="mt-4 text-xs text-white/65">Aucune carte bancaire · Aucun engagement</p>
        </div>
      </section>

      <StickyMobileCta />

      {/* Données structurées pour Google : l'application + la FAQ (peut donner des résultats enrichis) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        { "@context": "https://schema.org", "@type": "WebApplication", name: "Kanzen", applicationCategory: "EducationalApplication",
          operatingSystem: "Web", inLanguage: "fr", description: "Timer Pomodoro, jardin japonais à construire avec tes sessions de focus, XP, séries, planning et classement pour réviser régulièrement." },
        { "@context": "https://schema.org", "@type": "FAQPage",
          mainEntity: faqs.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
      ]) }} />

      {/* ── PIED DE PAGE ── */}
      <footer className="border-t border-white/[0.06] px-5 py-10 pb-24 sm:pb-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <Logo size={30} textClassName="text-base" />
          <nav className="flex flex-wrap gap-x-6 text-sm text-white/50" aria-label="Pied de page">
            <a href="#fonctionnalites" className="inline-flex min-h-11 items-center transition-colors hover:text-white">Fonctionnalités</a>
            <a href="#faq" className="inline-flex min-h-11 items-center transition-colors hover:text-white">FAQ</a>
            <Link href="/mentions-legales" className="inline-flex min-h-11 items-center transition-colors hover:text-white">Mentions légales</Link>
            <Link href="/confidentialite" className="inline-flex min-h-11 items-center transition-colors hover:text-white">Confidentialité</Link>
            <Link href="/conditions" className="inline-flex min-h-11 items-center transition-colors hover:text-white">Conditions</Link>
          </nav>
          <p className="text-sm text-white/65">© {new Date().getFullYear()} Kanzen</p>
        </div>
      </footer>
    </div>
  )
}
