import Link from "next/link"
import { AuthCard, authButton, authButtonStyle } from "@/components/auth-card"

export const metadata = { title: "Lien expiré" }

export default function AuthErrorPage() {
  return (
    <AuthCard title="Lien expiré" subtitle="Ce lien n'est plus valable : il a peut-être déjà servi, ou il date de plus d'une heure.">
      <div className="space-y-3">
        <Link href="/login" className={authButton} style={authButtonStyle}>Se connecter</Link>
        <Link href="/mot-de-passe-oublie" className="block text-center text-sm font-semibold text-brand hover:text-brand">Mot de passe oublié ?</Link>
      </div>
    </AuthCard>
  )
}
