"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Lock, Loader2, Check } from "lucide-react"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import { AuthCard, authInput, authButton, authButtonStyle } from "@/components/auth-card"

export default function NewPasswordPage() {
  const router = useRouter()
  const [ready, setReady] = useState<"wait" | "ok" | "nosession">("wait")
  const [pwd, setPwd] = useState("")
  const [pwd2, setPwd2] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => setReady(data.user ? "ok" : "nosession"))
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (pwd.length < 8) { setError("Au moins 8 caractères."); return }
    if (pwd !== pwd2) { setError("Les deux mots de passe ne sont pas identiques."); return }
    setLoading(true); setError(null)
    const { error } = await createClient().auth.updateUser({ password: pwd })
    setLoading(false)
    if (error) { setError(/different|same/i.test(error.message) ? "Choisis un mot de passe différent de l'ancien." : "Ça n'a pas marché. Redemande un lien et réessaie."); return }
    router.push("/dashboard")
  }

  if (ready === "wait") return <AuthCard title="Nouveau mot de passe"><div className="flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand" /></div></AuthCard>
  if (ready === "nosession") return (
    <AuthCard title="Lien expiré" subtitle="Ce lien n'est plus valable ou a déjà servi.">
      <Link href="/mot-de-passe-oublie" className={authButton} style={authButtonStyle}>Recevoir un nouveau lien</Link>
    </AuthCard>
  )

  return (
    <AuthCard title="Nouveau mot de passe" subtitle="Choisis-en un que tu n'utilises pas ailleurs.">
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="rounded-xl px-4 py-3 text-sm text-red-400" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>{error}</p>}
        {[["p1", "Nouveau mot de passe", pwd, setPwd], ["p2", "Confirme-le", pwd2, setPwd2]].map(([id, label, v, set]) => (
          <div key={id as string} className="space-y-1.5">
            <label htmlFor={id as string} className="text-xs font-semibold uppercase tracking-wider text-white/65">{label as string}</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55" />
              <Input id={id as string} type="password" autoComplete="new-password" placeholder="8 caractères minimum" value={v as string}
                onChange={e => (set as (s: string) => void)(e.target.value)} required className={authInput} />
            </div>
          </div>
        ))}
        <button type="submit" disabled={loading} className={authButton} style={authButtonStyle}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Check className="h-4 w-4" /> Enregistrer</>}
        </button>
      </form>
    </AuthCard>
  )
}
