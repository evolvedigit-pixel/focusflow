"use client"

import { useState } from "react"
import { SkyBackdrop } from "@/components/sky-backdrop"
import { LogoMark } from "@/components/logo"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import { Mail, Lock, User, Eye, EyeOff, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GlassCard } from "@/components/ui/glass-card"
import { currentNext } from "@/lib/next-path"
import { GoogleButton, fieldLabel } from "@/components/google-button"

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
      <div className="relative isolate min-h-screen flex items-center justify-center px-4">
        <SkyBackdrop soft />
        <GlassCard className="p-10 max-w-md w-full text-center" glow="cyan">
          <div className="flex justify-center"><LogoMark size={64}/></div>
          <h2 className="mb-2 mt-4 text-2xl font-bold">Vérifie ta boîte mail</h2>
          <p className="text-muted-foreground mb-6">
            On t'a envoyé un lien de confirmation à <span className="text-white font-medium">{email}</span>. Clique dessus pour activer ton compte et lancer ta première session.
          </p>
          <Link href="/login">
            <Button variant="outline" className="border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.06]">
              Retour à la connexion
            </Button>
          </Link>
        </GlassCard>
      </div>
    )
  }

  return (
    <div className="relative isolate min-h-screen flex items-center justify-center overflow-hidden px-4">
      <SkyBackdrop soft />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2 mb-6">
            <LogoMark size={42}/>
            <span className="text-2xl font-bold">Kanzen</span>
          </Link>
          <h1 className="text-3xl font-bold mb-2">Crée ton compte</h1>
          <p className="text-muted-foreground">Gratuit, sans carte bancaire. Prêt en 30 secondes.</p>
        </div>

        <GlassCard className="p-8" glow="purple">
          <GoogleButton />
          <form onSubmit={handleSignup} className="space-y-4">
            {error && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="signup-name" className={fieldLabel}>Prénom</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="signup-name" type="text" autoComplete="given-name"
                  placeholder="Ton prénom"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10 bg-white/[0.03] border-white/[0.1] focus:border-purple-500/50"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="signup-email" className={fieldLabel}>Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="signup-email" type="email" autoComplete="email"
                  placeholder="toi@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 bg-white/[0.03] border-white/[0.1] focus:border-purple-500/50"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="signup-password" className={fieldLabel}>Mot de passe</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="signup-password" type={showPassword ? "text" : "password"} autoComplete="new-password"
                  placeholder="8 caractères minimum"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 bg-white/[0.03] border-white/[0.1] focus:border-purple-500/50"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-brand text-on-brand border-0 hover:bg-brand-hover shadow-[0_0_20px_rgba(147,51,234,0.3)]"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Créer mon compte"}
            </Button>
            <p className="text-center text-xs leading-relaxed text-white/55">
              En créant un compte, tu acceptes les <Link href="/conditions" className="underline hover:text-white/80">conditions d&apos;utilisation</Link> et
              la <Link href="/confidentialite" className="underline hover:text-white/80">politique de confidentialité</Link>.
            </p>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Déjà un compte ?{" "}
            <Link href="/login" onClick={e => { const n = currentNext(""); if (n) { e.preventDefault(); router.push(`/login?next=${encodeURIComponent(n)}`) } }} className="text-purple-400 hover:text-purple-300 font-medium transition-colors">
              Se connecter
            </Link>
          </p>
        </GlassCard>
      </motion.div>
    </div>
  )
}
