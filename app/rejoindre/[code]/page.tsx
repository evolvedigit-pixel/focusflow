import type { Metadata } from "next"
import Link from "next/link"
import { createClient } from "@supabase/supabase-js"
import { Users, Timer, Sparkles } from "lucide-react"
import { SkyBackdrop } from "@/components/sky-backdrop"
import { LogoMark } from "@/components/logo"

// Page publique d'un lien d'invitation : « Léa t'invite à réviser sur StudySeal ».
// On n'affiche que le nom de la salle, le prénom de l'hôte et le nombre de membres.

type Preview = { name: string; host: string; members: number } | null

async function preview(code: string): Promise<Preview> {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  })
  const { data } = await supabase.rpc("room_preview", { p_code: code })
  return (data as Preview) ?? null
}

function clean(code: string) { return code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) }

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params
  const p = await preview(clean(code))
  const title = p ? `${p.host} t'invite à réviser sur StudySeal` : "Salle d'étude StudySeal"
  const description = p
    ? `Rejoins « ${p.name} » : un timer partagé pour réviser ensemble, chacun de son côté.`
    : "Un timer partagé pour réviser avec tes amis."
  return { title: { absolute: title }, description, openGraph: { title, description }, twitter: { title, description } }
}

export default async function RejoindrePage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params
  const code = clean(raw)
  const p = await preview(code)
  const next = encodeURIComponent(`/salle/${code}`)

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <SkyBackdrop soft />
      <div className="w-full max-w-md rounded-3xl border border-line bg-panel p-8 text-center shadow-[0_24px_60px_rgba(80,30,60,0.14)] backdrop-blur-xl">
        <div className="flex justify-center"><LogoMark size={56} /></div>
        {p ? (
          <>
            <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-brand">Invitation</p>
            <h1 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">{p.host} t'invite à réviser</h1>
            <p className="mt-3 text-white/75">Salle « <span className="font-semibold text-white">{p.name}</span> »
              {p.members > 1 && <> · {p.members} membres</>}</p>
            <ul className="mt-6 space-y-3 text-left text-sm text-white/80">
              <li className="flex gap-3"><Timer className="h-5 w-5 flex-shrink-0 text-brand" /> Un timer commun : vous démarrez et faites la pause en même temps.</li>
              <li className="flex gap-3"><Users className="h-5 w-5 flex-shrink-0 text-brand" /> Tu vois qui travaille, et sur quoi, en direct.</li>
              <li className="flex gap-3"><Sparkles className="h-5 w-5 flex-shrink-0 text-gold" /> Chaque session te rapporte de l'XP et garde ta série.</li>
            </ul>
            <Link href={`/signup?next=${next}`}
              className="mt-7 flex h-12 w-full items-center justify-center rounded-2xl bg-brand font-bold text-on-brand shadow-[0_10px_30px_color-mix(in_srgb,var(--brand)_40%,transparent)] hover:bg-brand-hover">
              Créer mon compte gratuit
            </Link>
            <Link href={`/login?next=${next}`} className="mt-3 block text-sm font-semibold text-white/75 hover:text-white">
              J'ai déjà un compte
            </Link>
          </>
        ) : (
          <>
            <h1 className="mt-5 text-2xl font-black">Cette salle n'existe plus</h1>
            <p className="mt-3 text-white/70">Le lien est peut-être incomplet, ou la salle a été fermée. Demande un nouveau lien à ton ami.</p>
            <Link href="/" className="mt-7 flex h-12 w-full items-center justify-center rounded-2xl bg-brand font-bold text-on-brand">Découvrir StudySeal</Link>
          </>
        )}
      </div>
    </div>
  )
}
