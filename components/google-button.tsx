"use client"

// Bouton « Continuer avec Google » + séparateur, partagé par la connexion et l'inscription.

import { useState } from "react"
import { motion } from "framer-motion"
import { Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { currentNext } from "@/lib/next-path"

export function GoogleButton({ separator = "ou avec ton email" }: { separator?: string }) {
  const [loading, setLoading] = useState(false)

  async function handleOAuth() {
    setLoading(true)
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(currentNext())}` },
    })
  }

  return (
    <>
      <motion.button type="button" whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
        onClick={handleOAuth} disabled={loading}
        className="mb-6 flex h-12 w-full items-center justify-center gap-3 rounded-xl text-sm font-semibold text-white transition-all"
        style={{ background: "color-mix(in srgb, var(--color-white) 6%, transparent)", border: "1px solid color-mix(in srgb, var(--color-white) 12%, transparent)" }}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
          <>
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Continuer avec Google
          </>
        )}
      </motion.button>
      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/[0.06]" /></div>
        <div className="relative flex justify-center">
          <span className="px-3 text-xs text-white/55" style={{ background: "color-mix(in srgb, var(--color-white) 3%, transparent)" }}>{separator}</span>
        </div>
      </div>
    </>
  )
}

/** Style commun des libellés de champs (connexion + inscription) */
export const fieldLabel = "text-xs font-semibold uppercase tracking-wider text-white/65"
