"use client"

// Page d'accueil StudySeal : « Révise ce que tu oublies. »
// Identité : la nuit d'encre, le papier crème, un seul rouge (le vermillon du sceau).
// Les démos tournent sur le vrai moteur (lib/memoire.ts). Aucune IA, aucun avis ni chiffre inventé.

import Link from "next/link"
import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowRight, Check, Menu, Minus, Plus, X } from "lucide-react"
import { LogoMark } from "@/components/logo"
import { LOGO } from "@/lib/brand-svg"
import { ProgramCard, RatingDemo, TonightCard } from "@/components/memory-demo"
import {
  CurveDraw, DayJPanel, GardenTile, HeroDemo, InkManifesto, NightTile, ReinkWord, Rise, RoomTile, SealTile, SealWall, StackedSteps, StickyCta,
  SubjectMarquee, TimerTile, type Step,
} from "@/components/landing-motion"

// ── Contenu ──────────────────────────────────────────────────────────────────
const faqs = [
  { q: "Comment StudySeal sait ce que j'oublie ?", a: "Par le calcul, sans IA. Chaque chapitre suit la courbe de l'oubli : sa mémoire baisse jour après jour. Quand tu le révises et que tu dis si c'était dur, moyen ou facile, StudySeal recalcule à quelle vitesse tu l'oublies et choisit le bon jour pour te le remontrer." },
  { q: "Mon programme n'est pas dans la liste.", a: "Les programmes de Terminale sont prêts à cocher. Pour les partiels, un BTS, une prépa ou un concours, tu ajoutes tes chapitres toi-même : un nom suffit." },
  { q: "Que se passe-t-il après les 7 jours d'essai ?", a: "Ton programme et ton historique restent là, rien n'est effacé. Pour continuer à recevoir ton plan du soir, tu débloques StudySeal pour 5 €, une seule fois. Pas d'abonnement." },
  { q: "StudySeal fait des fiches ou des résumés à ma place ?", a: "Non. StudySeal ne remplace ni ton cours ni tes fiches. Il te dit quoi revoir et quand ; la révision, c'est toi qui la fais, avec tes supports." },
  { q: "Et si je rate un soir ?", a: "Le plan du lendemain se recalcule tout seul. Rien ne se bloque, rien ne se perd : les chapitres les plus urgents remontent en tête." },
  { q: "Ça marche sur téléphone ?", a: "Oui. StudySeal tourne dans le navigateur de ton téléphone et de ton ordinateur, et s'installe sur l'écran d'accueil comme une appli." },
]

const included = [
  "Programmes de Terminale prêts à cocher",
  "Tes propres chapitres, sans limite",
  "Le plan du soir, recalculé chaque jour",
  "La carte de ta mémoire et les sceaux",
  "La projection pour le jour J",
  "Minuteur, salle d'étude, jardin",
  "Toutes les mises à jour à venir",
]

const steps: Step[] = [
  {
    n: "1", tone: "paper", title: "Coche ton programme.",
    text: "Tes matières, tes chapitres, ta date d'examen. Pour chaque chapitre, dis si tu le maîtrises déjà, un peu, ou pas du tout.",
    points: ["Programmes de Terminale déjà prêts", "Partiels, BTS, prépa : tu ajoutes les tiens", "Deux minutes, pas plus"],
    note: "c'est là que tout commence", demo: <ProgramCard />,
  },
  {
    n: "2", tone: "white", title: "Chaque soir, ton plan.",
    text: "StudySeal choisit les chapitres qui s'effacent le plus vite, dans le temps que tu as. Pas de liste interminable : juste ce qui compte ce soir.",
    points: ["Blocs de 25 minutes", "Recalculé chaque jour, même si tu rates un soir", "Un clic lance le minuteur"],
    note: "ce soir, pas demain", demo: <TonightCard />,
  },
  {
    n: "3", tone: "night", title: "Dis comment c'était.",
    text: "Dur, moyen ou facile. StudySeal ajuste la date du prochain rappel : plus c'est facile, plus il s'espace. Au bout de quelques passages, le chapitre est scellé.",
    points: ["Le prochain rappel tombe juste avant l'oubli", "Un sceau quand le chapitre tient plus d'une semaine", "Ta mémoire du programme monte, en direct"],
    note: "essaie, c'est en vrai", demo: <RatingDemo />,
  },
]

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6"
const kicker = "text-[13px] font-semibold uppercase tracking-[0.16em]"
const h2 = "ld text-[clamp(2.4rem,5.6vw,4.6rem)] font-semibold leading-[0.98] text-ink"

// ── Navigation ───────────────────────────────────────────────────────────────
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
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const f = () => setSolid(window.scrollY > window.innerHeight * 0.55)
    f(); window.addEventListener("scroll", f, { passive: true })
    return () => window.removeEventListener("scroll", f)
  }, [])
  const links = [["#oubli", "Pourquoi"], ["#methode", "Comment ça marche"], ["#jour-j", "Le jour J"], ["#prix", "Prix"]]
  const linkCls = solid ? "text-ink-2 hover:text-ink" : "text-[rgba(255,255,255,.92)] hover:text-[#fff]"
  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${solid ? "border-line bg-[rgba(246,245,242,.86)] text-ink backdrop-blur-xl" : "border-transparent bg-transparent text-[#fff]"}`}>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-[var(--cream)] focus:px-4 focus:py-2 focus:font-semibold focus:text-[var(--night)]">Aller au contenu</a>
      <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
        <Link href="/" aria-label="StudySeal, accueil" className="inline-flex min-h-11 items-center gap-2.5">
          <LogoMark size={32} tone={solid ? "brand" : "dark"} /><span className="ld text-xl font-semibold tracking-tight">StudySeal</span>
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-8 text-[15px] md:flex">
          {links.map(([h, l]) => <a key={h} href={h} className={`kz-link py-2 ${linkCls}`}>{l}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className={`kz-link hidden px-2 py-2 text-[15px] sm:block ${linkCls}`}>Connexion</Link>
          <Link href="/signup" className={`land-btn !min-h-11 !px-5 !text-[15px] ${solid ? "land-btn-seal" : "land-btn-cream"}`}>Essai gratuit</Link>
          <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="menu-mobile" aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full border md:hidden ${solid ? "border-line-strong" : "border-[rgba(255,255,255,.4)]"}`}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div id="menu-mobile" className="fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col overflow-y-auto bg-[var(--night)] px-4 py-6 text-[#fff] md:hidden">
          {links.map(([h, l]) => (
            <a key={h} href={h} onClick={() => setOpen(false)} className="ld flex min-h-16 items-center border-b border-[var(--hair)] text-3xl font-semibold">{l}</a>
          ))}
          <div className="mt-8 grid gap-3">
            <Link href="/signup" className="land-btn land-btn-seal">Construire mon plan <ArrowRight className="land-arrow h-5 w-5" /></Link>
            <Link href="/login" className="land-btn land-btn-ghost-dark">Connexion</Link>
          </div>
        </div>
      )}
    </header>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────
export function Landing({ fontClass = "" }: { fontClass?: string }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  return (
    <div className={`kz-land min-h-screen ${fontClass}`}>
      <Nav />

      <main id="contenu" tabIndex={-1} className="outline-none">
        {/* ── HÉROS ── */}
        <section className="land-red relative isolate overflow-hidden pt-28 sm:pt-36">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="land-blob-a absolute -left-[12%] bottom-[-8%] h-[36rem] w-[36rem] rounded-full bg-[radial-gradient(circle,rgba(255,140,60,.55),transparent_65%)] blur-3xl" />
            <div className="land-blob-b absolute -right-[12%] bottom-[10%] h-[30rem] w-[38rem] rounded-full bg-[radial-gradient(circle,rgba(120,10,0,.55),transparent_65%)] blur-3xl" />
            <div className="land-grain absolute inset-0" />
          </div>

          <div className={`${wrap} text-center`} data-enter>
            <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-[var(--hair)] bg-[rgba(255,255,255,.1)] px-4 py-2 text-[14px] text-[var(--cream-2)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--pop)]" />Bac, partiels, concours · sans IA
            </p>
            <h1 className="ld mx-auto mt-7 max-w-5xl text-[clamp(3rem,9vw,7.6rem)] font-semibold leading-[0.92] tracking-[-0.045em]">
              Révise ce que<br />tu <ReinkWord>oublies.</ReinkWord>
            </h1>
            <p className="mx-auto mt-7 max-w-2xl text-[clamp(1.05rem,1.6vw,1.25rem)] leading-relaxed text-[var(--cream-2)]">
              StudySeal suit chacun de tes chapitres et calcule ceux qui s&apos;effacent de ta mémoire. Chaque soir, il te dit quoi revoir, pour arriver au jour J en ayant tout gardé.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/signup" className="land-btn land-btn-seal w-full sm:w-auto">Construire mon plan <ArrowRight className="land-arrow h-5 w-5" /></Link>
              <a href="#oubli" className="land-btn land-btn-ghost-dark w-full sm:w-auto">Voir comment ça marche</a>
            </div>
            <p className="mt-5 text-[14px] text-[var(--cream-3)]">7 jours gratuits, sans carte bancaire · puis 5 € une fois, pour toujours</p>
          </div>

          <div className={`${wrap} mt-16 sm:mt-20`}>
            <div className="land-night-box"><HeroDemo /></div>
          </div>
          <div className="mt-16"><SubjectMarquee /></div>
        </section>

        {/* ── MANIFESTE ── */}
        <section id="oubli" aria-labelledby="oubli-titre" className="scroll-mt-16 py-28 sm:py-40">
          <div className={wrap}>
            <h2 id="oubli-titre" className={`${kicker} text-[var(--seal)]`}>Le problème</h2>
            <div className="mt-8 max-w-5xl">
              <InkManifesto
                text="Tu as révisé la guerre froide en novembre. En juin, il t'en reste quoi ? Sans rappel, un cours s'efface en quelques jours. StudySeal calcule, chapitre par chapitre, le bon moment pour le revoir."
                hot={["bon", "moment"]} />
            </div>
          </div>
        </section>

        {/* ── LA COURBE ── */}
        <section aria-labelledby="courbe-titre" className="border-t border-line bg-surface-2 py-24 sm:py-32">
          <div className={`${wrap} grid items-center gap-14 lg:grid-cols-[0.8fr_1.2fr]`}>
            <Rise>
              <p className={`${kicker} text-ink-2`}>Depuis 1885</p>
              <h2 id="courbe-titre" className={`${h2} mt-5`}>La science existait. Il manquait l&apos;outil.</h2>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-2">
                Hermann Ebbinghaus a mesuré la courbe de l&apos;oubli il y a 140 ans. Le remède est connu : revoir juste avant d&apos;oublier. Le difficile, c&apos;est de savoir quand, pour trente chapitres à la fois.
              </p>
              <p className="mt-4 max-w-md text-lg font-semibold text-ink">StudySeal fait ce calcul pour toi, chaque jour.</p>
            </Rise>
            <div className="rounded-[32px] border border-line bg-surface p-5 sm:p-8">
              <CurveDraw />
            </div>
          </div>
        </section>

        {/* ── COMMENT ÇA MARCHE ── */}
        <section id="methode" aria-labelledby="methode-titre" className="scroll-mt-16 py-24 sm:py-32">
          <div className={wrap}>
            <Rise className="mx-auto max-w-3xl text-center">
              <p className={`${kicker} text-[var(--seal)]`}>Comment ça marche</p>
              <h2 id="methode-titre" className={`${h2} mt-5`}>Trois gestes. Le reste, c&apos;est StudySeal.</h2>
            </Rise>
            <div className="mt-16">
              <StackedSteps steps={steps} />
            </div>
          </div>
        </section>

        {/* ── LE JOUR J ── */}
        <section id="jour-j" aria-labelledby="jourj-titre" className="land-red land-band scroll-mt-16 relative isolate overflow-hidden py-24 sm:py-32">
          <div className={`${wrap} grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]`}>
            <Rise>
              <p className={`${kicker} text-[#fff]`}>Le jour J</p>
              <h2 id="jourj-titre" className="ld mt-5 text-[clamp(2.4rem,5.6vw,4.6rem)] font-semibold leading-[0.98] text-[var(--cream)]">Sache dès aujourd&apos;hui si tu seras prêt.</h2>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-[var(--cream-2)]">
                StudySeal projette ton rythme jusqu&apos;à l&apos;examen. Si le compte n&apos;y est pas, tu le vois maintenant, pas la veille. Bouge le curseur.
              </p>
            </Rise>
            <div className="land-night-box"><DayJPanel /></div>
          </div>
        </section>

        {/* ── LE SCEAU ── */}
        <section aria-labelledby="sceau-titre" className="py-24 sm:py-32">
          <div className={wrap}>
            <Rise className="mx-auto max-w-3xl text-center">
              <p className={`${kicker} text-[var(--seal)]`}>Le sceau</p>
              <h2 id="sceau-titre" className={`${h2} mt-5`}>La preuve que c&apos;est acquis.</h2>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
                Quand un chapitre tient plus d&apos;une semaine sans rappel, StudySeal y pose un sceau vermillon. Ton objectif : sceller tout le programme avant le jour J.
              </p>
            </Rise>
            <div className="mx-auto mt-16 max-w-4xl rounded-[32px] border border-line bg-surface p-6 sm:p-10">
              <SealWall />
            </div>
          </div>
        </section>

        {/* ── TENIR LE RYTHME ── */}
        <section aria-labelledby="rythme-titre" className="border-t border-line bg-surface-2 py-24 sm:py-32">
          <div className={wrap}>
            <Rise className="max-w-3xl">
              <p className={`${kicker} text-ink-2`}>Pour tenir le rythme</p>
              <h2 id="rythme-titre" className={`${h2} mt-5`}>Tout est déjà dans l&apos;appli.</h2>
            </Rise>
            <ul className="mt-14 grid gap-4 md:grid-cols-6">
              <li className="land-card-lift flex flex-col justify-between gap-8 rounded-[28px] border border-line bg-surface p-7 md:col-span-4">
                <div><h3 className="ld text-2xl font-semibold text-ink">Un minuteur de 25 minutes</h3><p className="mt-2 text-[15px] text-ink-2">Pauses comprises. Quitte l&apos;onglet et la session compte moins.</p></div>
                <TimerTile />
              </li>
              <li className="land-card-lift flex flex-col justify-between gap-8 rounded-[28px] border border-line bg-surface p-7 md:col-span-2">
                <div><h3 className="ld text-2xl font-semibold text-ink">Les sceaux</h3><p className="mt-2 text-[15px] text-ink-2">Ce qui est acquis se voit d&apos;un coup d&apos;œil.</p></div>
                <SealTile />
              </li>
              <li className="land-card-lift flex flex-col justify-between gap-8 rounded-[28px] border border-line bg-surface p-7 md:col-span-2">
                <div><h3 className="ld text-2xl font-semibold text-ink">La salle d&apos;étude</h3><p className="mt-2 text-[15px] text-ink-2">Révise avec tes amis, à distance.</p></div>
                <RoomTile />
              </li>
              <li className="land-card-lift flex flex-col justify-between gap-8 rounded-[28px] border border-line bg-surface p-7 md:col-span-2">
                <div><h3 className="ld text-2xl font-semibold text-ink">Ton jardin</h3><p className="mt-2 text-[15px] text-ink-2">Chaque session rapporte des pièces pour faire pousser un jardin japonais.</p></div>
                <GardenTile />
              </li>
              <li className="land-card-lift flex flex-col justify-between gap-8 rounded-[28px] border border-line bg-surface p-7 md:col-span-2">
                <div><h3 className="ld text-2xl font-semibold text-ink">Jour et soir</h3><p className="mt-2 text-[15px] text-ink-2">Un mode doux pour les révisions tardives.</p></div>
                <NightTile />
              </li>
            </ul>
          </div>
        </section>

        {/* ── PRIX ── */}
        <section id="prix" aria-labelledby="prix-titre" className="scroll-mt-16 py-24 sm:py-32">
          <div className={wrap}>
            <Rise className="mx-auto max-w-3xl text-center">
              <p className={`${kicker} text-[var(--seal)]`}>Prix</p>
              <h2 id="prix-titre" className={`${h2} mt-5`}>5 €. Une fois.<br />Pour toujours.</h2>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-ink-2">Pas d&apos;abonnement, pas de pub, pas d&apos;IA. Tu essaies 7 jours, puis tu décides.</p>
            </Rise>
            <div className="mx-auto mt-14 grid max-w-4xl gap-4 md:grid-cols-[0.85fr_1.15fr]">
              <div className="flex flex-col rounded-[32px] border border-line bg-surface p-8">
                <h3 className="ld text-2xl font-semibold text-ink">L&apos;essai</h3>
                <p className="mt-4 flex items-end gap-2"><span className="ld text-6xl font-semibold leading-none text-ink">0 €</span><span className="pb-1.5 text-ink-2">pendant 7 jours</span></p>
                <ul className="mt-7 space-y-3 text-[15px] text-ink">
                  {["Tout StudySeal, sans limite", "Sans carte bancaire", "Ton programme reste à toi, même sans payer"].map(t => (
                    <li key={t} className="flex items-start gap-3"><Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand" aria-hidden />{t}</li>
                  ))}
                </ul>
                <ol className="mt-8 border-t border-line pt-6 text-[14px] text-ink-2" aria-label="Comment se passe l'essai">
                  {[
                    ["Jour 1", "Ton programme, puis ton premier plan du soir."],
                    ["Jours 5 à 7", "Un bandeau te prévient que l'essai se termine."],
                    ["Jour 8", "Tu débloques pour 5 €, ou tu t'arrêtes là. Rien n'est prélevé tout seul."],
                  ].map(([d, t], i, a) => (
                    <li key={d} className="relative flex gap-4 pb-4 last:pb-0">
                      {i < a.length - 1 && <span aria-hidden className="absolute left-[5px] top-4 h-full w-px bg-line" />}
                      <span aria-hidden className={`relative mt-1.5 h-[11px] w-[11px] flex-shrink-0 rounded-full ${i === a.length - 1 ? "bg-[var(--seal)]" : "border-2 border-[var(--seal)] bg-surface"}`} />
                      <p><b className="font-semibold text-ink">{d}</b> · {t}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="land-night land-glow-card relative flex flex-col overflow-hidden rounded-[32px] border border-[var(--hair)] p-8">
                <span aria-hidden className="ld absolute right-6 top-6 flex h-16 w-16 rotate-[-10deg] items-center justify-center rounded-[22%] land-stamp-grad text-[13px] font-semibold uppercase leading-tight tracking-[0.06em] text-[#fff8ee]">
                  <span className="absolute inset-[9%] rounded-[16%] border-[1.5px] border-[#fff8ee]/70" />À vie
                </span>
                <h3 className="ld text-2xl font-semibold text-[var(--cream)]">StudySeal</h3>
                <p className="mt-4 flex items-end gap-2"><span className="ld text-6xl font-semibold leading-none text-[var(--cream)]">5 €</span><span className="pb-1.5 text-[var(--cream-2)]">une seule fois</span></p>
                <ul className="mt-7 grid gap-3 text-[15px] text-[var(--cream)]">
                  {included.map(t => (
                    <li key={t} className="flex items-start gap-3"><Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-[var(--seal-hi)]" aria-hidden />{t}</li>
                  ))}
                </ul>
                <Link href="/signup" className="land-btn land-btn-seal mt-8 w-full whitespace-nowrap px-5 sm:px-[1.6rem]">Essayer 7 jours gratuits <ArrowRight className="land-arrow h-5 w-5" /></Link>
              </div>
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" aria-labelledby="faq-titre" className="border-t border-line bg-surface-2 py-24 sm:py-32">
          <div className={`${wrap} max-w-3xl`}>
            <Rise className="text-center">
              <p className={`${kicker} text-ink-2`}>Questions</p>
              <h2 id="faq-titre" className={`${h2} mt-5`}>Avant de commencer.</h2>
            </Rise>
            <div className="mt-12 grid gap-3">
              {faqs.map((f, i) => {
                const open = openFaq === i
                return (
                  <div key={f.q} className="rounded-[22px] border border-line bg-surface px-5 sm:px-6">
                    <h3>
                      <button onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} aria-controls={`faq-${i}`}
                        className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left text-[17px] font-semibold text-ink">
                        {f.q}
                        <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full transition-colors ${open ? "bg-[var(--seal-stamp)] text-[#fff8ee]" : "bg-muted text-ink"}`}>
                          {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        </span>
                      </button>
                    </h3>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div id={`faq-${i}`} key="a" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                          <p className="pb-5 pr-8 leading-relaxed text-ink-2">{f.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── APPEL FINAL ── */}
        <section id="fin" aria-labelledby="final-titre" className="land-night land-final relative isolate overflow-hidden py-28 sm:py-40">
          <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute -right-16 top-1/2 -z-10 h-[clamp(14rem,34vw,30rem)] w-[clamp(14rem,34vw,30rem)] -translate-y-1/2 select-none"><rect x="3" y="3" width="94" height="94" rx={LOGO.radius} fill="none" stroke="rgba(212,47,11,.24)" strokeWidth="1.4" /><path d={LOGO.top} fill="none" stroke="rgba(212,47,11,.24)" strokeWidth={LOGO.stroke} strokeLinecap="round" /><path d={LOGO.bottom} fill="none" stroke="rgba(212,47,11,.24)" strokeWidth={LOGO.stroke} strokeLinecap="round" /></svg>
          <div className={`${wrap} relative`}>
            <Rise>
              <h2 id="final-titre" className="ld max-w-4xl text-[clamp(2.8rem,8vw,6.8rem)] font-semibold leading-[0.94] tracking-[-0.045em] text-[var(--cream)]">
                Ce soir, tu sauras <span className="land-grad-text">quoi réviser.</span>
              </h2>
              <p className="mt-6 max-w-lg text-lg text-[var(--cream-2)]">Ton plan est prêt deux minutes après l&apos;inscription. Chaque chapitre revu au bon moment finit scellé.</p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Link href="/signup" className="land-btn land-btn-seal">Construire mon plan <ArrowRight className="land-arrow h-5 w-5" /></Link>
                <Link href="/login" className="land-btn land-btn-ghost-dark">J&apos;ai déjà un compte</Link>
              </div>
            </Rise>
          </div>
        </section>
      </main>

      {/* Données structurées pour Google : l'application + la FAQ */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        { "@context": "https://schema.org", "@type": "WebApplication", name: "StudySeal", applicationCategory: "EducationalApplication",
          operatingSystem: "Web", inLanguage: "fr",
          description: "Planning de révision pour le bac et les partiels : StudySeal calcule chaque jour les chapitres que tu es en train d'oublier et te dit quoi revoir.",
          offers: { "@type": "Offer", price: "5", priceCurrency: "EUR" } },
        { "@context": "https://schema.org", "@type": "FAQPage",
          mainEntity: faqs.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
      ]) }} />

      <footer className="land-night border-t border-[var(--hair)] pb-28 pt-14 sm:pb-16">
        <div className={`${wrap} grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]`}>
          <div>
            <span className="inline-flex items-center gap-2.5"><LogoMark size={30} /><span className="ld text-xl font-semibold">StudySeal</span></span>
            <p className="mt-3 max-w-xs text-sm text-[var(--cream-2)]">Le planning de révision qui sait ce que tu oublies.</p>
          </div>
          <nav aria-label="Produit" className="flex flex-col text-sm text-[var(--cream-2)]">
            <a href="#methode" className="inline-flex min-h-11 items-center hover:text-[var(--cream)]">Comment ça marche</a>
            <a href="#jour-j" className="inline-flex min-h-11 items-center hover:text-[var(--cream)]">Le jour J</a>
            <a href="#prix" className="inline-flex min-h-11 items-center hover:text-[var(--cream)]">Prix</a>
            <Link href="/login" className="inline-flex min-h-11 items-center hover:text-[var(--cream)]">Connexion</Link>
          </nav>
          <nav aria-label="Informations légales" className="flex flex-col text-sm text-[var(--cream-2)]">
            <Link href="/mentions-legales" className="inline-flex min-h-11 items-center hover:text-[var(--cream)]">Mentions légales</Link>
            <Link href="/confidentialite" className="inline-flex min-h-11 items-center hover:text-[var(--cream)]">Confidentialité</Link>
            <Link href="/conditions" className="inline-flex min-h-11 items-center hover:text-[var(--cream)]">Conditions d&apos;utilisation</Link>
          </nav>
        </div>
        <p className={`${wrap} mt-10 text-sm text-[var(--cream-3)]`}>© {new Date().getFullYear()} StudySeal</p>
      </footer>

      <StickyCta />
    </div>
  )
}
