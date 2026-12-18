"use client"

// Page d'accueil Kanzen : « le GPS de tes révisions ».
// Promesse : savoir chaque soir quoi revoir, pour arriver au jour J en ayant tout retenu.
// Les démos tournent sur le vrai moteur (lib/memoire.ts). Aucune IA, aucun avis ni chiffre inventé.

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Check, Menu, Minus, Plus, ShieldCheck, Timer, Users, Flower2, X } from "lucide-react"
import { Logo } from "@/components/logo"
import { MemoryMap, RatingDemo, TonightCard, ProgramCard, ProjectionSlider, ForgettingCurve } from "@/components/memory-demo"

// ── Contenu ──────────────────────────────────────────────────────────────────
const faqs = [
  { q: "Comment Kanzen sait ce que j'oublie ?", a: "Par le calcul, sans IA. Chaque chapitre suit la courbe de l'oubli : sa mémoire baisse jour après jour. Quand tu le révises et que tu dis si c'était dur, moyen ou facile, Kanzen recalcule à quelle vitesse tu l'oublies et choisit le bon jour pour te le remontrer." },
  { q: "Mon programme n'est pas dans la liste.", a: "Les programmes de Terminale sont prêts à cocher. Pour les partiels, un BTS, une prépa ou un concours, tu ajoutes tes chapitres toi-même : un nom suffit." },
  { q: "Que se passe-t-il après les 7 jours d'essai ?", a: "Ton programme et ton historique restent là, rien n'est effacé. Pour continuer à recevoir ton plan du soir, tu débloques Kanzen pour 5 €, une seule fois. Pas d'abonnement." },
  { q: "Kanzen fait des fiches ou des résumés à ma place ?", a: "Non. Kanzen ne remplace ni ton cours ni tes fiches. Il te dit quoi revoir et quand ; la révision, c'est toi qui la fais, avec tes supports." },
  { q: "Et si je rate un soir ?", a: "Le plan du lendemain se recalcule tout seul. Rien ne se bloque, rien ne se perd : les chapitres les plus urgents remontent en tête." },
  { q: "Ça marche sur téléphone ?", a: "Oui. Kanzen tourne dans le navigateur de ton téléphone et de ton ordinateur, et s'installe sur l'écran d'accueil comme une appli." },
]

const included = [
  "Programmes de Terminale prêts à cocher",
  "Tes propres chapitres, sans limite de matière",
  "Le plan du soir, recalculé chaque jour",
  "La carte de ta mémoire",
  "La projection pour le jour J",
  "Minuteur, salle d'étude, jardin",
  "Mode jour et mode soir",
  "Toutes les mises à jour à venir",
]

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6"
const h2 = "font-display text-[clamp(2.1rem,4.4vw,3.4rem)] font-bold leading-[1.04] text-ink"
const eyebrow = "mb-5 inline-flex rounded-full bg-brand-soft px-3.5 py-1.5 text-sm font-extrabold text-brand"
const btnPrimary = "kz-cta inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 text-center text-[17px] font-extrabold leading-tight"
const btnGhost = "kz-btn inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-line-strong bg-surface px-6 py-4 text-center text-[17px] font-bold leading-tight text-ink hover:border-ink"
const card = "rounded-[28px] border-2 border-line bg-surface"
const section = "scroll-mt-16 border-t-2 border-line py-20 lg:flex lg:min-h-[calc(100svh-4rem)] lg:flex-col lg:justify-center lg:py-24"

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
  const links = [["#oubli", "Pourquoi"], ["#methode", "Comment ça marche"], ["#jour-j", "Le jour J"], ["#prix", "Prix"]]
  return (
    <header className="sticky top-0 z-50 border-b-2 border-line bg-[color-mix(in_srgb,var(--paper)_92%,transparent)] backdrop-blur">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2 focus:font-bold">Aller au contenu</a>
      <div className={`${wrap} flex h-16 items-center justify-between gap-4`}>
        <Link href="/" aria-label="Kanzen, accueil" className="kz-btn inline-flex min-h-11 items-center"><Logo size={32} /></Link>
        <nav aria-label="Principal" className="hidden items-center gap-7 text-[15px] font-bold text-ink-2 md:flex">
          {links.map(([h, l]) => <a key={h} href={h} className="kz-link py-2 hover:text-ink">{l}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="kz-link hidden px-2 py-2 text-[15px] font-bold text-ink-2 hover:text-ink sm:block">Connexion</Link>
          <Link href="/signup" className="kz-cta inline-flex h-11 items-center rounded-xl px-4 text-sm font-extrabold">Essai gratuit</Link>
          <button onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="menu-mobile" aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            className="kz-btn inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-line text-ink md:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div id="menu-mobile" className="fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col gap-1 overflow-y-auto bg-[var(--paper)] px-4 py-6 md:hidden">
          {links.map(([h, l]) => (
            <a key={h} href={h} onClick={() => setOpen(false)} className="flex min-h-14 items-center border-b-2 border-line font-display text-2xl font-bold text-ink">{l}</a>
          ))}
          <div className="mt-6 grid gap-3">
            <Link href="/signup" className={btnPrimary}>Construire mon plan <ArrowRight className="h-5 w-5" /></Link>
            <Link href="/login" className={btnGhost}>Connexion</Link>
          </div>
        </div>
      )}
    </header>
  )
}

// ── Page ─────────────────────────────────────────────────────────────────────
export function Landing() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  return (
    <div className="min-h-screen text-ink">
      <Nav />

      <main id="contenu" tabIndex={-1} className="outline-none">
        {/* ── HÉROS : la carte de mémoire en direct ── */}
        <section className="flex min-h-[calc(100svh-4rem)] items-center py-10 lg:py-12">
          <div className={`${wrap} grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12`}>
            <div data-enter>
              <p className={eyebrow}>Bac, partiels, concours</p>
              <h1 className="font-display text-[clamp(2.6rem,5.4vw,4.4rem)] font-bold leading-[1] tracking-[-0.02em] text-ink">
                Ne révise plus au&nbsp;hasard.<br /><span className="text-brand">Revois ce que tu&nbsp;oublies.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-2">
                Kanzen suit chacun de tes chapitres et calcule ceux qui s'effacent de ta mémoire. Chaque soir, il te dit quoi revoir. Toi, tu n'as plus qu'à t'y mettre.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/signup" className={btnPrimary}>Construire mon plan <ArrowRight className="h-5 w-5" /></Link>
                <a href="#methode" className={btnGhost}>Comment ça marche</a>
              </div>
              <p className="mt-5 flex items-start gap-2 text-[15px] text-ink-2">
                <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand" />
                <span><b className="text-ink">7 jours gratuits, sans carte bancaire.</b> Ensuite 5&nbsp;€ une fois, pour toujours.</span>
              </p>
            </div>
            <div data-enter className="min-w-0"><MemoryMap /></div>
          </div>
        </section>

        {/* ── L'OUBLI ── */}
        <section id="oubli" aria-labelledby="oubli-titre" className={`${section} bg-surface-2`}>
          <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]`}>
            <div>
              <p className={eyebrow}>Pourquoi</p>
              <h2 id="oubli-titre" className={h2}>Tu as révisé en novembre. En juin, il en reste quoi&nbsp;?</h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-2">
                Sans rappel, un chapitre s'efface en quelques jours. C'est la courbe de l'oubli, décrite par Hermann Ebbinghaus en 1885. Le remède est connu : revoir juste avant d'oublier. Le difficile, c'est de savoir quand, pour trente chapitres à la fois.
              </p>
              <p className="mt-4 max-w-md text-lg font-bold leading-relaxed text-ink">Kanzen fait ce calcul pour toi, tous les jours.</p>
            </div>
            <div className={`${card} p-5 sm:p-7`}>
              <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
                <span className="flex items-center gap-2 text-ink-2"><span className="h-1.5 w-6 rounded-full bg-ink-fade" />Révisé une fois</span>
                <span className="flex items-center gap-2 text-ink-2"><span className="h-1.5 w-6 rounded-full bg-brand" />Revu aux bons moments</span>
              </div>
              <ForgettingCurve />
            </div>
          </div>
        </section>

        {/* ── COMMENT ÇA MARCHE ── */}
        <section id="methode" aria-labelledby="methode-titre" className={section}>
          <div className={wrap}>
            <div className="max-w-2xl">
              <p className={eyebrow}>Comment ça marche</p>
              <h2 id="methode-titre" className={h2}>Deux minutes pour démarrer. Ensuite, tu suis le plan.</h2>
            </div>
            <ol className="mt-12 grid gap-4 md:grid-cols-3">
              {([
                ["1", "Coche ton programme", "Tes matières, tes chapitres, ta date d'examen. Dis ce que tu maîtrises déjà.", <ProgramCard key="a" />],
                ["2", "Chaque soir, ton plan", "Les chapitres qui s'effacent le plus, dans le temps que tu as choisi.", <TonightCard key="b" />],
                ["3", "Dis comment c'était", "Kanzen ajuste la date du prochain rappel. Plus c'est facile, plus il s'espace.", <RatingDemo key="c" />],
              ] as const).map(([n, t, d, el]) => (
                <li key={n} className={`${card} flex flex-col gap-6 p-6`}>
                  <div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-display text-lg font-bold text-on-brand">{n}</span>
                    <h3 className="mt-3 font-display text-xl font-bold">{t}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{d}</p>
                  </div>
                  {el}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ── LE JOUR J ── */}
        <section id="jour-j" aria-labelledby="jourj-titre" className={`${section} bg-surface-2`}>
          <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr]`}>
            <div>
              <p className={eyebrow}>Le jour J</p>
              <h2 id="jourj-titre" className={h2}>Sache dès aujourd'hui si tu seras prêt.</h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-2">
                Kanzen projette ton rythme jusqu'à l'examen. Si le compte n'y est pas, tu le vois maintenant, pas la veille. Bouge le curseur.
              </p>
            </div>
            <ProjectionSlider />
          </div>
        </section>

        {/* ── TENIR LE RYTHME ── */}
        <section aria-labelledby="rythme-titre" className="border-t-2 border-line py-20">
          <div className={wrap}>
            <h2 id="rythme-titre" className="max-w-2xl font-display text-[clamp(1.8rem,3.4vw,2.6rem)] font-bold leading-[1.08] text-ink">Et pour tenir le rythme, tout est déjà là.</h2>
            <ul className="mt-10 grid gap-4 md:grid-cols-3">
              {([
                [Timer, "Un minuteur de 25 minutes", "Lancé depuis ton plan, pauses comprises. Quitte l'onglet et la session compte moins."],
                [Users, "La salle d'étude", "Un code, tes amis, le même minuteur pour tout le monde."],
                [Flower2, "Ton jardin", "Chaque session terminée rapporte des pièces pour faire pousser un jardin japonais."],
              ] as const).map(([Icon, t, d]) => (
                <li key={t} className={`${card} flex gap-4 p-6`}>
                  <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-gold-soft text-gold"><Icon className="h-6 w-6" /></span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">{t}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── PRIX ── */}
        <section id="prix" aria-labelledby="prix-titre" className={`${section} bg-surface-2`}>
          <div className={`${wrap} grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]`}>
            <div>
              <p className={eyebrow}>Prix</p>
              <h2 id="prix-titre" className={h2}>5 € une fois.<br /><span className="text-brand">Jusqu'au bac et après.</span></h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-2">
                Moins qu'une heure de cours particulier, et c'est réglé pour toujours. Pas d'abonnement, pas de pub, pas d'IA. Tu essaies 7 jours, puis tu décides.
              </p>
            </div>
            <div className={`${card} relative p-7 sm:p-9`}>
              <p className="absolute -top-4 left-7 rounded-full bg-gold-soft px-3.5 py-1.5 text-sm font-extrabold text-gold">Accès à vie</p>
              <div className="flex items-end gap-3">
                <p className="font-display text-7xl font-bold leading-none text-ink">5&nbsp;€</p>
                <p className="pb-2 font-bold text-ink-2">une fois</p>
              </div>
              <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                {included.map(t => (
                  <li key={t} className="flex items-start gap-2.5 text-[15px] text-ink">
                    <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-brand text-on-brand"><Check className="h-3.5 w-3.5" /></span>{t}
                  </li>
                ))}
              </ul>
              <Link href="/signup" className={`${btnPrimary} mt-8 w-full`}>Commencer mes 7 jours gratuits <ArrowRight className="h-5 w-5" /></Link>
              <p className="mt-4 text-center text-sm text-ink-2">Sans carte bancaire. Ton programme reste à toi, même sans payer.</p>
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" aria-labelledby="faq-titre" className={section}>
          <div className={`${wrap} grid gap-10 lg:grid-cols-[0.8fr_1.2fr]`}>
            <div>
              <p className={eyebrow}>Questions</p>
              <h2 id="faq-titre" className={h2}>Ce qu'on nous demande avant de commencer.</h2>
            </div>
            <div className="grid gap-3">
              {faqs.map((f, i) => {
                const open = openFaq === i
                return (
                  <div key={f.q} className={`${card} px-5`}>
                    <h3>
                      <button onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} aria-controls={`faq-${i}`}
                        className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left font-display text-lg font-bold text-ink hover:text-brand">
                        {f.q}
                        <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${open ? "bg-brand text-on-brand" : "bg-muted text-ink"}`}>
                          {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        </span>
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
        <section aria-labelledby="final-titre" className="bg-brand py-20 text-on-brand lg:py-28">
          <div className={`${wrap} flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end`}>
            <div>
              <h2 id="final-titre" className="max-w-3xl font-display text-[clamp(2.4rem,6vw,4.5rem)] font-bold leading-[1] tracking-[-0.02em]">
                Ce soir, tu sauras quoi réviser.
              </h2>
              <p className="mt-4 text-lg opacity-90">Ton plan est prêt deux minutes après l'inscription.</p>
            </div>
            <Link href="/signup" className={`${btnPrimary} flex-shrink-0`}>Construire mon plan <ArrowRight className="h-5 w-5" /></Link>
          </div>
        </section>
      </main>

      {/* Données structurées pour Google : l'application + la FAQ */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        { "@context": "https://schema.org", "@type": "WebApplication", name: "Kanzen", applicationCategory: "EducationalApplication",
          operatingSystem: "Web", inLanguage: "fr",
          description: "Planning de révision pour le bac et les partiels : Kanzen calcule chaque jour les chapitres que tu es en train d'oublier et te dit quoi revoir.",
          offers: { "@type": "Offer", price: "5", priceCurrency: "EUR" } },
        { "@context": "https://schema.org", "@type": "FAQPage",
          mainEntity: faqs.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
      ]) }} />

      <footer className="border-t-2 border-line py-12">
        <div className={`${wrap} grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]`}>
          <div>
            <Logo size={30} textClassName="text-base" />
            <p className="mt-3 max-w-xs text-sm text-ink-2">Le planning de révision qui sait ce que tu oublies.</p>
          </div>
          <nav aria-label="Produit" className="flex flex-col text-sm font-bold text-ink-2">
            <a href="#methode" className="inline-flex min-h-11 items-center hover:text-ink">Comment ça marche</a>
            <a href="#jour-j" className="inline-flex min-h-11 items-center hover:text-ink">Le jour J</a>
            <a href="#prix" className="inline-flex min-h-11 items-center hover:text-ink">Prix</a>
            <Link href="/login" className="inline-flex min-h-11 items-center hover:text-ink">Connexion</Link>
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
