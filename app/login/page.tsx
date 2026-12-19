"use client"

import { useState } from "react"
import { AuthShell, authInput, authLabel, authButton, authLink } from "@/components/auth-shell"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { GoogleButton } from "@/components/google-button"
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight } from "lucide-react"
import { Input } from "@/components/ui/input"
import { currentNext } from "@/lib/next-path"

export default function LoginPage() {
  const [email, setEmail]               = useState("")
  const [password, setPassword]         = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading]           = useState(false)
  const [error, setError]               = useState<string | null>(null)
  const router = useRouter()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError("Email ou mot de passe incorrect.")
      setLoading(false)
    } else {
      router.push(currentNext())
      router.refresh()
    }
  }

  return (
    <AuthShell title="Bon retour" subtitle="Ton plan du soir et ta carte de mémoire t'attendent." asideTitle="Ton plan du soir est prêt."
      footer={<>Pas encore de compte ?{" "}
        <Link href="/signup" onClick={e => { const n = currentNext(""); if (n) { e.preventDefault(); router.push(`/signup?next=${encodeURIComponent(n)}`) } }} className={authLink}>
          Créer un compte
        </Link></>}>
      <GoogleButton />
      <form onSubmit={handleLogin} className="space-y-5" noValidate={false}>
        {error && (
          <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-bold text-red-400">{error}</p>
        )}
        <div className="space-y-2">
          <label htmlFor="login-email" className={authLabel}>Email</label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" aria-hidden />
            <Input id="login-email" type="email" autoComplete="email" placeholder="toi@exemple.com" value={email}
              onChange={e => setEmail(e.target.value)} required className={authInput} />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className={authLabel}>Mot de passe</label>
            <Link href="/mot-de-passe-oublie" className="text-sm font-bold text-brand underline-offset-4 hover:underline">Oublié ?</Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" aria-hidden />
            <Input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" value={password}
              onChange={e => setPassword(e.target.value)} required className={`${authInput} pr-12`} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-2 hover:text-ink">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <button type="submit" disabled={loading} className={authButton}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Se connecter <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>
    </AuthShell>
  )
}
