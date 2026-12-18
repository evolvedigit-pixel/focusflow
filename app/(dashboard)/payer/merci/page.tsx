"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Loader2 } from "lucide-react"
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
    <div className="mx-auto max-w-xl py-16 text-center" aria-live="polite">
      {state === "wait" && (<>
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-ink-2" aria-hidden />
        <h1 className="mt-5 font-display text-3xl font-bold text-ink">On confirme ton paiement…</h1>
      </>)}
      {state === "ok" && (<>
        <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">Merci ! StudySeal est à toi, pour toujours.</h1>
        <p className="mt-3 text-lg text-ink-2">Un reçu t'a été envoyé par e-mail par Stripe.</p>
        <Link href="/programme" className="kz-cta mt-8 inline-flex min-h-14 items-center rounded-2xl px-7 text-[17px] font-extrabold">Voir mon plan du jour</Link>
      </>)}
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
