"use client"

import { useState } from "react"
import { Mail, Loader2, ArrowRight, MailCheck } from "lucide-react"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import { AuthCard, authInput, authButton, authButtonStyle } from "@/components/auth-card"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError(null)
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${location.origin}/auth/callback?next=/nouveau-mot-de-passe`,
    })
    setLoading(false)
    // Même message que le compte existe ou non : on ne révèle pas qui est inscrit
    if (error && /rate|limit|seconds/i.test(error.message)) { setError("Trop de demandes d'un coup. Attends une minute et réessaie."); return }
    setSent(true)
  }

  if (sent) return (
    <AuthCard title="Regarde tes e-mails" subtitle={`Si un compte existe pour ${email.trim()}, un lien vient d'être envoyé.`}>
      <div className="flex flex-col items-center gap-3 text-center">
        <MailCheck className="h-10 w-10 text-brand" />
        <p className="text-sm text-white/70">Clique sur le lien dans l&apos;e-mail pour choisir un nouveau mot de passe. Pense à vérifier tes spams.</p>
        <button onClick={() => setSent(false)} className="mt-2 text-sm font-semibold text-violet-400 hover:text-violet-300">Je n&apos;ai rien reçu, renvoyer</button>
      </div>
    </AuthCard>
  )

  return (
    <AuthCard title="Mot de passe oublié" subtitle="Indique ton e-mail : on t'envoie un lien pour en choisir un nouveau.">
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="rounded-xl px-4 py-3 text-sm text-red-400" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>{error}</p>}
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wider text-white/65">Email</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/55" />
            <Input id="email" type="email" placeholder="toi@exemple.com" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" className={authInput} />
          </div>
        </div>
        <button type="submit" disabled={loading} className={authButton} style={authButtonStyle}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Recevoir le lien <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>
    </AuthCard>
  )
}
