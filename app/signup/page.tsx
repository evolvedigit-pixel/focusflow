"use client"

import { useState } from "react"
import { AuthShell, authInput, authLabel, authButton, authLink } from "@/components/auth-shell"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Mail, Lock, User, Eye, EyeOff, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { currentNext } from "@/lib/next-path"
import { GoogleButton } from "@/components/google-button"

export default function SignupPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const router = useRouter()

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(currentNext())}`,
      },
    })

    if (error) {
      setError(error.message.includes("registered") ? "Un compte existe déjà avec cet e-mail."
        : error.message.includes("Password") ? "Le mot de passe doit faire au moins 8 caractères."
        : "Inscription impossible. Vérifie tes informations et réessaie.")
      setLoading(false)
    } else {
      setSuccess(true)
      setLoading(false)
    }
  }

  if (success) {
    return (
      <AuthShell title="Regarde tes e-mails" subtitle={`Un lien de confirmation vient de partir vers ${email}. Clique dessus pour activer ton compte et lancer ta première session.`}
        footer={<Link href="/login" className={authLink}>← Retour à la connexion</Link>}>
        <div className="rounded-xl border border-line bg-surface p-4 text-sm text-ink-2">Rien reçu après quelques minutes ? Regarde dans les courriers indésirables.</div>
      </AuthShell>
    )
  }

  const field = (id: string, label: string, icon: React.ReactNode, input: React.ReactNode) => (
    <div className="space-y-2">
      <label htmlFor={id} className={authLabel}>{label}</label>
      <div className="relative">{icon}{input}</div>
    </div>
  )
  const ic = "absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2"

  return (
    <AuthShell title="Crée ton compte" subtitle="7 jours gratuits, sans carte bancaire. 50 pièces offertes pour ton premier arbre."
      footer={<>Déjà un compte ?{" "}
        <Link href="/login" onClick={e => { const n = currentNext(""); if (n) { e.preventDefault(); router.push(`/login?next=${encodeURIComponent(n)}`) } }} className={authLink}>
          Se connecter
        </Link></>}>
      <GoogleButton />
      <form onSubmit={handleSignup} className="space-y-5">
        {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-bold text-red-400">{error}</p>}
        {field("signup-name", "Prénom", <User className={ic} aria-hidden />,
          <Input id="signup-name" type="text" autoComplete="given-name" placeholder="Ton prénom" value={name} onChange={e => setName(e.target.value)} className={authInput} required />)}
        {field("signup-email", "Email", <Mail className={ic} aria-hidden />,
          <Input id="signup-email" type="email" autoComplete="email" placeholder="toi@exemple.com" value={email} onChange={e => setEmail(e.target.value)} className={authInput} required />)}
        {field("signup-password", "Mot de passe", <Lock className={ic} aria-hidden />, <>
          <Input id="signup-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="8 caractères minimum"
            value={password} onChange={e => setPassword(e.target.value)} className={`${authInput} pr-12`} minLength={8} required aria-describedby="signup-password-hint" />
          <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-2 hover:text-ink">
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </>)}
        <p id="signup-password-hint" className="-mt-3 text-sm text-ink-2">Au moins 8 caractères.</p>
        <button type="submit" disabled={loading} className={authButton}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Créer mon compte"}
        </button>
        <p className="text-sm leading-relaxed text-ink-2">
          En créant un compte, tu acceptes les <Link href="/conditions" className="underline underline-offset-2 hover:text-ink">conditions d&apos;utilisation</Link> et
          la <Link href="/confidentialite" className="underline underline-offset-2 hover:text-ink">politique de confidentialité</Link>.
        </p>
      </form>
    </AuthShell>
  )
}
