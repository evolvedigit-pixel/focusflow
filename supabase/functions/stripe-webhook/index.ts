// Stripe prévient ici quand un paiement est réussi (même si l'élève ferme la page avant le retour).
// Déployée sans vérification de jeton Supabase : c'est la signature Stripe qui fait foi.
// Secret requis : STRIPE_WEBHOOK_SECRET (commence par whsec_)
import { createClient } from "npm:@supabase/supabase-js@2"

const enc = new TextEncoder()

async function verify(payload: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map(p => p.split("=") as [string, string]))
  const t = Number(parts.t)
  const sigs = header.split(",").filter(p => p.startsWith("v1=")).map(p => p.slice(3))
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > 300) return false
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(`${t}.${payload}`)))
  const hex = [...mac].map(b => b.toString(16).padStart(2, "0")).join("")
  // Comparaison à temps constant
  return sigs.some(s => s.length === hex.length && [...s].reduce((d, c, i) => d | (c.charCodeAt(0) ^ hex.charCodeAt(i)), 0) === 0)
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET")
  if (!secret) return new Response("non configuré", { status: 503 })
  const payload = await req.text()
  if (!(await verify(payload, req.headers.get("stripe-signature") ?? "", secret))) return new Response("signature", { status: 400 })

  const event = JSON.parse(payload)
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object
    const uid = s.client_reference_id ?? s.metadata?.user_id
    if (s.payment_status === "paid" && uid) {
      const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } })
      const { error } = await admin.rpc("kz_mark_paid", { p_user: uid, p_session: s.id, p_amount: s.amount_total, p_currency: s.currency })
      if (error) { console.error(error); return new Response("erreur", { status: 500 }) }
    }
  }
  return new Response("ok")
})
