"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Loader2, ShieldCheck } from "lucide-react"
import { PageHero, Em } from "@/components/app-motion"
import { callPaiement, getAccess } from "@/lib/acces"

function Merci() {
  const sid = useSearchParams().get("session_id")
  const [state, setState] = useState<"wait" | "ok" | "pending">("wait")

  useEffect(() => {
    let tries = 0, stop = false
    const check = async () => {
      if (stop) return
      const r = sid ? await callPaiement({ action: "verifier", session_id: sid }) : {}
      const a = await getAccess()
      if (r.paid || a?.paid) { setState("ok"); return }
      if (++tries >= 6) { setState("pending"); return }
      setTimeout(check, 2500)
    }
    check()
    return () => { stop = true }
  }, [sid])

  return (
    <div className={`mx-auto py-16 text-center ${state === "ok" ? "max-w-3xl py-6" : "max-w-xl"}`} aria-live="polite">
      {state === "wait" && (<>
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-ink-2" aria-hidden />
        <h1 className="mt-5 font-display text-3xl font-bold text-ink">On confirme ton paiement…</h1>
      </>)}
      {state === "ok" && (
        <div className="text-left">
          <PageHero tone="red" kicker="Paiement reçu" icon={ShieldCheck}
            title={<>Merci ! StudySeal est à toi, <Em>pour toujours.</Em></>}
            sub="Un reçu t'a été envoyé par e-mail par Stripe."
            actions={<Link href="/programme" className="ss-btn ss-btn-ink ss-shine">Voir mon plan du jour</Link>} />
        </div>
      )}
      {state === "pending" && (<>
        <h1 className="font-display text-3xl font-bold text-ink">Paiement en cours de confirmation</h1>
        <p className="mt-3 text-ink-2">Ça peut prendre quelques minutes. Recharge cette page un peu plus tard. Si ton accès n'est toujours pas débloqué, écris-nous : tu ne seras pas débité deux fois.</p>
      </>)}
    </div>
  )
}

export default function MerciPage() {
  return <Suspense fallback={null}><Merci /></Suspense>
}
