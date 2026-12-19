"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Check, Loader2, ShieldCheck } from "lucide-react"
import { motion } from "framer-motion"
import { PageHero, Em } from "@/components/app-motion"
import { getAccess, callPaiement, type Access } from "@/lib/acces"

const included = [
  "Ton plan de révision, recalculé chaque jour",
  "La carte de ta mémoire, chapitre par chapitre",
  "La projection pour le jour J",
  "Minuteur, salle d'étude, jardin, statistiques",
  "Toutes les mises à jour à venir",
]

const ERRORS: Record<string, string> = {
  paiement_ferme: "Le paiement n'est pas encore ouvert. Réessaie un peu plus tard.",
  consentement: "Coche la case pour continuer.",
  connexion: "Ta session a expiré. Reconnecte-toi puis réessaie.",
}

export default function PayerPage() {
  const [a, setA] = useState<Access | null>(null)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => { getAccess().then(setA).catch(() => {}) }, [])

  const pay = async () => {
    if (!consent) { setErr(ERRORS.consentement); return }
    setBusy(true); setErr(null)
    const r = await callPaiement({ consent: true })
    if (r.url) { window.location.assign(r.url); return }
    if (r.already) { setA(x => x && { ...x, paid: true, hasAccess: true }); setBusy(false); return }
    setErr(ERRORS[r.error ?? ""] ?? "Le paiement n'a pas pu démarrer. Vérifie ta connexion et réessaie.")
    setBusy(false)
  }

  if (a?.paid) return (
    <div className="mx-auto max-w-3xl py-6">
      <PageHero tone="red" kicker="Accès à vie" icon={ShieldCheck}
        title={<>StudySeal est à toi, <Em>pour toujours.</Em></>}
        sub="Ton accès est débloqué. Merci de soutenir StudySeal."
        actions={<Link href="/programme" className="ss-btn ss-btn-ink ss-shine">Ouvrir mon programme</Link>} />
    </div>
  )

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-2">
      <PageHero tone="red" kicker="Accès à vie" icon={ShieldCheck}
        title={<>Débloque StudySeal <Em>pour toujours.</Em></>}
        sub={a && !a.paid ? (a.hasAccess ? `Il te reste ${a.daysLeft} jour${a.daysLeft > 1 ? "s" : ""} d'essai. Tu peux payer maintenant ou à la fin.` : "Ton essai est terminé. Ton programme t'attend.") : "Un seul paiement, pas d'abonnement, rien à résilier."}
        stats={[
          { value: 0, suffix: " €", label: "d'abonnement, jamais" },
          { value: 7, suffix: " jours", label: "d'essai offerts" },
          { value: 0, text: "∞", label: "durée de l'accès" },
        ]} />

      <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-[2rem] border-2 border-transparent p-6 shadow-[0_30px_70px_-44px_rgba(212,47,11,.7)] [background:linear-gradient(var(--surface),var(--surface))_padding-box,linear-gradient(135deg,#ffb02e,#e0380d_60%,#9c1b05)_border-box] sm:p-8">
        <div className="flex items-end gap-3">
          <p className="ss-seal-text font-display text-7xl font-bold leading-none tracking-[-0.05em]">5&nbsp;€</p>
          <p className="pb-2 font-bold text-ink-2">une fois, TTC</p>
        </div>
        <ul className="mt-6 space-y-3">
          {included.map(t => (
            <li key={t} className="flex items-start gap-2.5 text-ink">
              <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#ff8a2a,#d42f0b)] text-[#fff]"><Check className="h-3.5 w-3.5" /></span>{t}
            </li>
          ))}
        </ul>

        <label className="mt-7 flex cursor-pointer items-start gap-3 rounded-2xl bg-surface-2 p-4 text-sm leading-relaxed text-ink">
          <input type="checkbox" checked={consent} onChange={e => { setConsent(e.target.checked); setErr(null) }}
            className="mt-0.5 h-5 w-5 flex-shrink-0 accent-[var(--brand)]" aria-describedby={err ? "pay-err" : undefined} />
          <span>
            Je veux accéder à StudySeal tout de suite après le paiement. J'accepte les{" "}
            <Link href="/conditions#prix" className="font-bold underline">conditions de vente</Link> et je reconnais perdre
            mon droit de rétractation de 14 jours dès que l'accès est débloqué.
          </span>
        </label>

        {err && <p id="pay-err" role="alert" className="mt-3 text-sm font-bold text-ink">{err}</p>}

        <button onClick={pay} disabled={busy} className="kz-cta ss-shine mt-6 inline-flex min-h-14 w-full items-center justify-center gap-2 px-6 text-[17px] font-semibold disabled:opacity-60">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Redirection vers le paiement" /> : "Payer 5 € avec Stripe"}
        </button>
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-ink-2">
          <ShieldCheck className="h-4 w-4 text-brand" /> Carte, Apple Pay ou Google Pay. StudySeal ne voit jamais ta carte.
        </p>
      </motion.section>
    </div>
  )
}
