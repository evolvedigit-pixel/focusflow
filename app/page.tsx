"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import {
  Sparkles, ArrowRight, Timer, Trophy, BarChart3,
  Zap, Target, Flame, BookOpen, CheckSquare, Calendar, ChevronDown,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { GlassCard } from "@/components/ui/glass-card"

const highlights = [
  { icon:Timer, title:"Un timer qui te tient", color:"from-purple-500 to-blue-500",
    description:"Pomodoro, travail profond ou durée libre, en plein écran immersif avec sons d'ambiance. Pauses automatiques, matière par matière, et le timer reste exact même si tu changes d'onglet." },
  { icon:Zap, title:"De l'XP pour chaque effort", color:"from-yellow-500 to-amber-500",
    description:"Sessions, tâches, habitudes, journal : tout rapporte de l'XP. Des quêtes du jour te donnent un objectif clair et ta série de jours multiplie tes gains jusqu'à ×1,5." },
  { icon:Flame, title:"Une série à ne pas casser", color:"from-orange-500 to-red-500",
    description:"Chaque jour travaillé allonge ta série. Le calendrier de l'année te montre tes efforts d'un coup d'œil, et FocusFlow te prévient quand ta série est en danger." },
]

const features = [
  { icon:CheckSquare, title:"Tâches",          description:"Organise tes tâches par priorité. Chaque tâche terminée rapporte de l'XP." },
  { icon:Calendar,    title:"Planning",        description:"Planifie ta semaine visuellement, créneau par créneau." },
  { icon:BookOpen,    title:"Journal",         description:"Note ce que tu as appris chaque jour." },
  { icon:Target,      title:"Objectifs",       description:"Découpe tes grands objectifs en étapes concrètes." },
  { icon:BarChart3,   title:"Statistiques",    description:"Ta meilleure heure, tes matières, ta progression semaine après semaine." },
  { icon:Trophy,      title:"Classement",      description:"Compare ta progression avec les autres étudiants." },
]

const useCases = [
  { emoji:"🎓", title:"Partiels & examens", text:"Planifie tes révisions semaine par semaine, découpe chaque matière en sessions courtes et vois ta progression jusqu'au jour J." },
  { emoji:"📚", title:"Bac, concours & prépa", text:"Tiens le rythme sur des mois grâce aux séries de jours et aux habitudes : la régularité bat les nuits blanches." },
  { emoji:"💡", title:"Projets & mémoire", text:"Transforme un gros projet en tâches du jour concrètes, note ce que tu apprends dans ton journal et avance sans procrastiner." },
]

const faqs = [
  { q:"FocusFlow est-il vraiment gratuit ?", a:"Oui. Toutes les fonctionnalités sont gratuites, sans carte bancaire ni période d'essai." },
  { q:"C'est quoi la méthode Pomodoro ?", a:"Tu travailles en blocs de concentration (25 minutes par défaut) séparés de courtes pauses. C'est une méthode simple et reconnue pour rester concentré plus longtemps et éviter la fatigue." },
  { q:"Comment je gagne de l'XP ?", a:"Chaque session de focus, tâche terminée et habitude cochée te rapporte de l'XP. Tu montes en niveau et tu peux te comparer aux autres dans le classement." },
  { q:"Mes données sont-elles privées ?", a:"Tes tâches, ton journal et tes habitudes ne sont visibles que par toi. Seuls ton pseudo et ton XP apparaissent dans le classement." },
  { q:"Ça marche sur téléphone ?", a:"Oui, FocusFlow fonctionne dans le navigateur de ton téléphone, de ta tablette et de ton ordinateur." },
]

const steps = [
  { num:"01", title:"Crée ton compte", desc:"Inscription gratuite en 30 secondes. Aucune carte bancaire requise.", emoji:"✨" },
  { num:"02", title:"Lance ta première session", desc:"Démarre un timer focus et commence à accumuler des XP dès la première minute.", emoji:"⏱️" },
  { num:"03", title:"Construis tes habitudes", desc:"Ajoute tes habitudes quotidiennes et ne brise jamais ta chaîne de discipline.", emoji:"🔥" },
  { num:"04", title:"Monte en niveau", desc:"Complète des tâches, écris dans ton journal et grimpe dans le classement.", emoji:"🏆" },
]

function LiveTimer() {
  const TOTAL = 25 * 60
  const [left, setLeft] = useState(18 * 60 + 42)
  useEffect(() => {
    const id = setInterval(() => setLeft(l => (l <= 1 ? TOTAL : l - 1)), 1000)
    return () => clearInterval(id)
  }, [])
  const R = 55, CIRC = 2 * Math.PI * R
  const done = (TOTAL - left) / TOTAL
  return (
    <div className="relative mb-4 flex h-32 w-32 items-center justify-center">
      <svg className="absolute h-full w-full -rotate-90" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8"/>
        <circle cx="64" cy="64" r={R} fill="none" stroke="url(#grad)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - done)} style={{ transition:"stroke-dashoffset 1s linear" }}/>
        <defs>
          <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7c3aed"/>
            <stop offset="100%" stopColor="#22d3ee"/>
          </linearGradient>
        </defs>
      </svg>
      <span className="text-3xl font-black tabular-nums text-white" style={{ fontFamily:"var(--font-sora),sans-serif" }}>
        {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
      </span>
    </div>
  )
}

function StickyMobileCta() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 520)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive:true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  return (
    <div className={`fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.08] bg-black/70 p-3 backdrop-blur-xl transition-transform duration-300 sm:hidden ${show ? "translate-y-0" : "translate-y-full"}`}
      style={{ paddingBottom:"max(12px, env(safe-area-inset-bottom))" }}>
      <Link href="/login" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl font-bold text-white"
        style={{ background:"linear-gradient(135deg,#7c3aed,#6366f1)" }}>
        Commencer gratuitement <ArrowRight className="h-4 w-4"/>
      </Link>
    </div>
  )
}

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background:"#09090b" }}>

      {/* Halos fond */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-0 left-1/4 h-[600px] w-[600px] rounded-full bg-purple-500/15 blur-[130px]"/>
        <div className="absolute bottom-0 right-1/4 h-[500px] w-[500px] rounded-full bg-cyan-500/10 blur-[130px]"/>
        <div className="absolute top-1/2 left-0 h-[300px] w-[300px] rounded-full bg-violet-500/08 blur-[100px]"/>
      </div>

      {/* ── NAVBAR ── */}
      <motion.nav initial={{ opacity:0, y:-20 }} animate={{ opacity:1, y:0 }}
        className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.06] bg-black/30 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl shadow-lg"
              style={{ background:"linear-gradient(135deg,#7c3aed,#6366f1)", boxShadow:"0 0 20px rgba(124,58,237,0.4)" }}>
              <Sparkles className="h-4 w-4 text-white"/>
            </div>
            <div>
              <span className="text-lg font-bold text-white" style={{ fontFamily:"var(--font-sora),sans-serif", letterSpacing:"-0.3px" }}>FocusFlow</span>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden text-sm text-white/40 hover:text-white transition-colors sm:block">
              Se connecter
            </Link>
            <Link href="/login">
              <Button className="bg-gradient-to-r from-purple-500 to-cyan-500 text-white border-0 hover:opacity-90 shadow-lg">
                <span className="sm:hidden">Commencer</span>
                <span className="hidden sm:inline">Commencer gratuitement</span>
              </Button>
            </Link>
          </div>
        </div>
      </motion.nav>

      {/* ── HERO ── */}
      <section className="relative pt-36 pb-24 px-6">
        <div className="mx-auto max-w-7xl">
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1 }}
            className="mx-auto max-w-4xl text-center">

            {/* Badge */}
            <motion.div initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.05 }}
              className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.04] px-4 py-2 text-sm text-white/60 backdrop-blur-sm">
              <Flame className="h-4 w-4 text-orange-400"/>
              <span>Tes révisions, version jeu de progression</span>
            </motion.div>

            <h1 className="mb-6 font-black tracking-tight text-balance"
              style={{ fontFamily:"var(--font-sora),sans-serif", fontSize:"clamp(36px,5.2vw,68px)", lineHeight:1.1, letterSpacing:"-1.5px" }}>
              Maîtrise ta{" "}
              <span className="bg-gradient-to-r from-purple-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent">
                concentration.
              </span>
              <br/>Construis ta{" "}
              <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                discipline.
              </span>
            </h1>

            <p className="mb-10 text-lg text-white/50 text-pretty sm:text-xl max-w-2xl mx-auto" style={{ lineHeight:1.7 }}>
              FocusFlow transforme tes sessions de travail en expérience RPG. Gagne des XP, monte en niveau,
              maintiens ta chaîne de jours et deviens la meilleure version de toi-même.
            </p>

            <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
              <Link href="/login">
                <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
                  className="flex items-center gap-2 h-14 px-8 rounded-xl text-white font-bold text-base transition-all"
                  style={{ background:"linear-gradient(135deg,#7c3aed,#6366f1)", boxShadow:"0 8px 32px rgba(124,58,237,0.4)" }}>
                  Commencer gratuitement
                  <ArrowRight className="h-5 w-5"/>
                </motion.button>
              </Link>
              <Link href="#fonctionnalites">
                <motion.button whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }}
                  className="flex items-center gap-2 h-14 px-8 rounded-xl text-white/60 font-medium text-base transition-all border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06] hover:text-white">
                  Voir les fonctionnalités
                </motion.button>
              </Link>
            </div>

            {/* Social proof */}
            <div className="mt-10 flex items-center justify-center gap-6 flex-wrap">
              {[
                { value:"100%", label:"Gratuit" },
                { value:"∞",    label:"Sessions illimitées" },
                { value:"0",    label:"Carte bancaire" },
              ].map((s,i) => (
                <div key={i} className="text-center">
                  <div className="text-2xl font-black text-white" style={{ fontFamily:"var(--font-sora),sans-serif" }}>{s.value}</div>
                  <div className="text-xs text-white/50 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* ── APERÇU PRODUIT ── */}
          <motion.div initial={{ opacity:0, y:40 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.3, duration:0.6 }}
            className="mt-20">
            <GlassCard className="mx-auto max-w-5xl overflow-hidden p-3" glow="purple">
              <div className="rounded-xl p-6 sm:p-8"
                style={{ background:"linear-gradient(135deg,rgba(124,58,237,0.08),rgba(99,102,241,0.05))" }}>
                <div className="grid gap-4 sm:grid-cols-3">

                  {/* Timer */}
                  <div className="flex flex-col items-center justify-center rounded-2xl bg-white/[0.03] p-6">
                    <LiveTimer/>
                    <p className="text-sm text-white/40">Session Focus</p>
                    <div className="mt-3 flex items-center gap-1.5 rounded-full px-3 py-1"
                      style={{ background:"rgba(74,222,128,0.12)", border:"1px solid rgba(74,222,128,0.2)" }}>
                      <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"/>
                      <span className="text-xs text-green-400 font-medium">En cours</span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex flex-col gap-3">
                    {[
                      { label:"Aujourd'hui",     value:"3h 45m", sub:"Focus total",      color:"#a855f7" },
                      { label:"Série actuelle",  value:"12 jours", sub:"Continue !",     color:"#f97316" },
                      { label:"XP cette semaine",value:"+840",    sub:"Niveau 8 → 9",    color:"#fbbf24" },
                    ].map((s,i) => (
                      <div key={i} className="rounded-2xl bg-white/[0.03] px-4 py-3">
                        <p className="text-xs text-white/30">{s.label}</p>
                        <p className="text-xl font-black" style={{ fontFamily:"var(--font-sora),sans-serif", color:s.color }}>{s.value}</p>
                        <p className="text-[10px] text-white/40 mt-0.5">{s.sub}</p>
                      </div>
                    ))}
                  </div>

                  {/* Classement */}
                  <div className="rounded-2xl bg-white/[0.03] p-4">
                    <p className="mb-3 text-sm font-semibold text-white/70">🏆 Classement de la semaine</p>
                    <div className="space-y-2.5">
                      {[
                        { name:"Inès", xp:"2 840 XP", w:"85%" },
                        { name:"Toi",  xp:"2 210 XP", w:"65%" },
                        { name:"Hugo", xp:"1 950 XP", w:"55%" },
                      ].map((u,i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold text-white flex-shrink-0"
                            style={{ background:i===0?"linear-gradient(135deg,#fbbf24,#f59e0b)":i===1?"linear-gradient(135deg,#9ca3af,#6b7280)":"linear-gradient(135deg,#d97706,#b45309)" }}>
                            {i+1}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between mb-0.5">
                              <span className="text-[10px] text-white/60">{u.name}</span>
                              <span className="text-[10px] text-white/40">{u.xp}</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                              <div className="h-full rounded-full" style={{ width:u.w, background:"linear-gradient(90deg,#7c3aed,#a855f7)" }}/>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </GlassCard>
            <p className="mt-4 text-center text-xs text-white/40">Aperçu de l'interface</p>
          </motion.div>
        </div>
      </section>

      {/* ── COMMENT ÇA MARCHE ── */}
      <section className="relative py-24 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="reveal mb-16 text-center">
            <h2 className="text-3xl font-black sm:text-4xl text-white mb-4"
              style={{ fontFamily:"var(--font-sora),sans-serif", letterSpacing:"-0.5px" }}>
              Commence en{" "}
              <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                4 étapes simples
              </span>
            </h2>
            <p className="text-white/40 max-w-xl mx-auto">Pas besoin de configuration complexe. Lance-toi maintenant.</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step,i) => (
              <div key={i} className="reveal">
                <div className="relative rounded-2xl p-6 h-full"
                  style={{ background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.06)" }}>
                  <div className="text-4xl mb-4">{step.emoji}</div>
                  <div className="text-xs font-bold text-white/40 mb-2 tracking-widest">{step.num}</div>
                  <h3 className="font-bold text-white text-base mb-2">{step.title}</h3>
                  <p className="text-sm text-white/55 leading-relaxed">{step.desc}</p>
                  {i < steps.length-1 && (
                    <div className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 text-white/20 z-10">
                      <ArrowRight size={20}/>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="fonctionnalites" className="relative py-24 px-6 scroll-mt-20">
        <div className="mx-auto max-w-7xl">
          <div className="reveal mb-16 text-center">
            <h2 className="text-3xl font-black sm:text-4xl text-white mb-4"
              style={{ fontFamily:"var(--font-sora),sans-serif", letterSpacing:"-0.5px" }}>
              Tout ce qu'il te faut pour{" "}
              <span className="bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                rester focalisé
              </span>
            </h2>
            <p className="text-white/40 max-w-2xl mx-auto">
              Des fonctionnalités puissantes pour construire de meilleures habitudes et atteindre tes objectifs.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {highlights.map((f) => (
              <div key={f.title} className="reveal">
                <GlassCard className="h-full p-7" glow="purple">
                  <div className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${f.color}`}>
                    <f.icon className="h-7 w-7 text-white"/>
                  </div>
                  <h3 className="mb-2 text-xl font-bold text-white" style={{ fontFamily:"var(--font-sora),sans-serif" }}>{f.title}</h3>
                  <p className="text-sm leading-relaxed text-white/60">{f.description}</p>
                </GlassCard>
              </div>
            ))}
          </div>

          <div className="reveal mt-8">
            <p className="mb-4 text-center text-sm text-white/50">Et aussi :</p>
            <div className="flex flex-wrap justify-center gap-2">
              {features.map((feature) => (
                <span key={feature.title} title={feature.description}
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm text-white/70">
                  <feature.icon className="h-4 w-4 text-violet-300"/> {feature.title}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

            {/* ── POUR LES ÉTUDIANTS ── */}
      <section className="relative py-24 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="reveal mb-16 text-center">
            <h2 className="text-3xl font-black sm:text-4xl text-white mb-4"
              style={{ fontFamily:"var(--font-sora),sans-serif", letterSpacing:"-0.5px" }}>
              Pensé pour tes{" "}
              <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                révisions
              </span>
            </h2>
            <p className="text-white/50 max-w-xl mx-auto">Que tu prépares tes partiels, le bac ou un concours, FocusFlow t'aide à travailler mieux, pas plus.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {useCases.map((u) => (
              <div key={u.title} className="reveal">
                <GlassCard className="p-6 h-full">
                  <div className="text-3xl mb-4">{u.emoji}</div>
                  <h3 className="mb-2 text-base font-bold text-white">{u.title}</h3>
                  <p className="text-sm text-white/50 leading-relaxed">{u.text}</p>
                </GlassCard>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="relative py-24 px-6">
        <div className="mx-auto max-w-3xl">
          <div className="reveal mb-12 text-center">
            <h2 className="text-3xl font-black sm:text-4xl text-white mb-4"
              style={{ fontFamily:"var(--font-sora),sans-serif", letterSpacing:"-0.5px" }}>
              Questions fréquentes
            </h2>
          </div>
          <div className="space-y-3">
            {faqs.map((f) => (
              <details key={f.q} className="reveal group rounded-2xl border border-white/[0.08] bg-white/[0.03] px-6 py-4 open:bg-white/[0.05]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-white [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="h-5 w-5 flex-shrink-0 text-white/40 transition-transform group-open:rotate-180"/>
                </summary>
                <p className="mt-3 text-sm text-white/60 leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ── */}
      <section className="relative py-24 px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="reveal">
            <GlassCard className="p-12" glow="purple">
              <div className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{ background:"radial-gradient(ellipse at 50% 0%,rgba(124,58,237,0.15),transparent 70%)" }}/>
              <h2 className="mb-4 text-3xl font-black text-white sm:text-4xl relative"
                style={{ fontFamily:"var(--font-sora),sans-serif", letterSpacing:"-0.5px" }}>
                Prêt à transformer tes révisions ?
              </h2>
              <p className="mb-8 text-white/40 relative max-w-lg mx-auto leading-relaxed">
                Crée ton compte en 30 secondes et lance ta première session de focus dès maintenant.
              </p>
              <Link href="/login">
                <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
                  className="relative flex items-center gap-2 h-14 px-10 rounded-xl text-white font-bold text-base mx-auto"
                  style={{ background:"linear-gradient(135deg,#7c3aed,#6366f1)", boxShadow:"0 8px 32px rgba(124,58,237,0.5)" }}>
                  Commencer gratuitement aujourd'hui
                  <ArrowRight className="h-5 w-5"/>
                </motion.button>
              </Link>
              <p className="mt-4 text-xs text-white/40 relative">Aucune carte bancaire · Aucun engagement · 100% gratuit</p>
            </GlassCard>
          </div>
        </div>
      </section>

      <StickyMobileCta/>

      {/* ── FOOTER ── */}
      <footer className="border-t border-white/[0.06] py-10 px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ background:"linear-gradient(135deg,#7c3aed,#6366f1)" }}>
              <Sparkles className="h-4 w-4 text-white"/>
            </div>
            <span className="font-bold text-white" style={{ fontFamily:"var(--font-sora),sans-serif" }}>FocusFlow</span>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/50">
            <Link href="#fonctionnalites" className="hover:text-white transition-colors">Fonctionnalités</Link>
            <Link href="#faq" className="hover:text-white transition-colors">FAQ</Link>
            <Link href="/mentions-legales" className="hover:text-white transition-colors">Mentions légales</Link>
            <Link href="/confidentialite" className="hover:text-white transition-colors">Confidentialité</Link>
          </nav>
          <p className="text-sm text-white/40">© {new Date().getFullYear()} FocusFlow</p>
        </div>
      </footer>

    </div>
  )
}
