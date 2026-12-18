"use client"

import { useState } from "react"
import { SkyBackdrop } from "@/components/sky-backdrop"
import { LogoMark } from "@/components/logo"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { GoogleButton, fieldLabel } from "@/components/google-button"
import { motion } from "framer-motion"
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
    <div className="relative isolate min-h-screen flex items-center justify-center overflow-hidden px-4">
      <SkyBackdrop soft />

      {/* Halos fond */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute top-0 left-1/4 h-[500px] w-[500px] rounded-full bg-purple-500/15 blur-[130px]"/>
        <div className="absolute bottom-0 right-1/4 h-[400px] w-[400px] rounded-full bg-cyan-500/10 blur-[130px]"/>
        <div className="absolute top-1/2 left-0 h-[200px] w-[200px] rounded-full bg-violet-500/08 blur-[80px]"/>
      </div>

      {/* Grille décorative */}
      <div className="pointer-events-none fixed inset-0 opacity-[0.02]"
        style={{ backgroundImage:"linear-gradient(color-mix(in srgb, var(--brand) 100%, transparent) 1px,transparent 1px),linear-gradient(90deg,color-mix(in srgb, var(--brand) 100%, transparent) 1px,transparent 1px)", backgroundSize:"60px 60px" }}/>

      <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.4 }}
        className="w-full max-w-md relative z-10">

        {/* Logo + titre */}
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-7 group">
            <LogoMark size={42}/>
            <span className="text-2xl font-black text-white" style={{ fontFamily:"var(--font-display)", letterSpacing:"-0.4px" }}>
              Kanzen
            </span>
          </Link>
          <h1 className="text-3xl font-black text-white mb-2" style={{ fontFamily:"var(--font-display)", letterSpacing:"-0.5px" }}>
            Bon retour
          </h1>
          <p className="text-white/65 text-sm">Connecte-toi pour continuer ta progression</p>
        </div>

        {/* Carte */}
        <div className="rounded-2xl p-8 relative overflow-hidden"
          style={{ background:"color-mix(in srgb, var(--color-white) 3%, transparent)", border:"1px solid color-mix(in srgb, var(--color-white) 8%, transparent)", backdropFilter:"blur(20px)", boxShadow:"0 24px 80px rgba(0,0,0,0.4)" }}>

          {/* Halo intérieur */}
          <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full pointer-events-none"
            style={{ background:"radial-gradient(circle,color-mix(in srgb, var(--brand) 12%, transparent),transparent 70%)", filter:"blur(20px)" }}/>

          <GoogleButton />

          {/* Formulaire */}
          <form onSubmit={handleLogin} className="space-y-4">

            {error && (
              <motion.div initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }}
                className="rounded-xl px-4 py-3 text-sm text-red-400"
                style={{ background:"rgba(239,68,68,0.08)", border:"1px solid rgba(239,68,68,0.2)" }}>
                {error}
              </motion.div>
            )}

            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="login-email" className={fieldLabel}>Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/55"/>
                <Input id="login-email" type="email" autoComplete="email" placeholder="toi@exemple.com" value={email}
                  onChange={e => setEmail(e.target.value)} required
                  className="pl-10 h-12 bg-white/[0.04] border-white/[0.08] focus:border-violet-500/50 rounded-xl text-white placeholder:text-white/55"/>
              </div>
            </div>

            {/* Mot de passe */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className={fieldLabel}>Mot de passe</label>
                <Link href="/mot-de-passe-oublie" className="text-xs font-semibold text-violet-400 hover:text-violet-300">Mot de passe oublié ?</Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/55"/>
                <Input id="login-password" type={showPassword?"text":"password"} autoComplete="current-password" placeholder="••••••••" value={password}
                  onChange={e => setPassword(e.target.value)} required
                  className="pl-10 pr-10 h-12 bg-white/[0.04] border-white/[0.08] focus:border-violet-500/50 rounded-xl text-white placeholder:text-white/55"/>
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/55 hover:text-white/60 transition-colors">
                  {showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                </button>
              </div>
            </div>

            {/* Bouton connexion */}
            <motion.button type="submit" disabled={loading}
              whileHover={{ scale:1.02 }} whileTap={{ scale:0.98 }}
              className="w-full h-12 rounded-xl text-sm font-bold text-on-brand flex items-center justify-center gap-2 transition-all mt-2"
              style={{ background:"var(--brand)", boxShadow:"0 8px 24px color-mix(in srgb, var(--brand) 35%, transparent)" }}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin"/> : <>Se connecter <ArrowRight className="h-4 w-4"/></>}
            </motion.button>
          </form>

          {/* Lien inscription */}
          <p className="mt-6 text-center text-sm text-white/55">
            Pas encore de compte ?{" "}
            <Link href="/signup" onClick={e => { const n = currentNext(""); if (n) { e.preventDefault(); router.push(`/signup?next=${encodeURIComponent(n)}`) } }} className="text-violet-400 hover:text-violet-300 font-semibold transition-colors">
              Créer un compte gratuit
            </Link>
          </p>
        </div>

        {/* Retour landing */}
        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-white/55 hover:text-white/65 transition-colors">
            ← Retour à l'accueil
          </Link>
        </div>

      </motion.div>
    </div>
  )
}
