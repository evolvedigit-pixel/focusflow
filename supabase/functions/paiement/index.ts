// Paiement unique de 5 € avec Stripe Checkout.
//   { consent: true }                       → crée la page de paiement Stripe, renvoie { url }
//   { action: "verifier", session_id: "…" } → au retour de Stripe, confirme le paiement
// Secret requis (Supabase → Edge Functions → Secrets) : STRIPE_SECRET_KEY
import { createClient } from "npm:@supabase/supabase-js@2"

const PRICE_CENTS = 500
const ALLOWED = [
  /^https:\/\/focusflow-omega-roan\.vercel\.app$/,
  /^https:\/\/focusflow-[a-z0-9-]+-evolvedigit-4684s-projects\.vercel\.app$/,
  /^http:\/\/localhost:\d+$/,
]
const SITE = "https://focusflow-omega-roan.vercel.app"

function cors(origin: string | null) {
  const ok = origin && ALLOWED.some(r => r.test(origin))
  return {
    "Access-Control-Allow-Origin": ok ? origin! : SITE,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  }
}

async function stripe(path: string, key: string, body?: URLSearchParams) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data?.error?.message ?? "Erreur Stripe")
  return data
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin")
  const headers = { ...cors(origin), "Content-Type": "application/json" }
  const reply = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers })
  if (req.method === "OPTIONS") return new Response("ok", { headers })
  if (req.method !== "POST") return reply({ error: "méthode" }, 405)

  const key = Deno.env.get("STRIPE_SECRET_KEY")
  if (!key) return reply({ error: "paiement_ferme" }, 503)

  // Qui paie ? On vérifie le jeton de connexion de l'élève
  const url = Deno.env.get("SUPABASE_URL")!
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } })
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "")
  const { data: { user } } = await admin.auth.getUser(token)
  if (!user) return reply({ error: "connexion" }, 401)

  let body: { consent?: boolean; action?: string; session_id?: string }
  try { body = await req.json() } catch { return reply({ error: "requête" }, 400) }

  try {
    if (body.action === "verifier") {
      if (!body.session_id || !/^cs_[A-Za-z0-9_]+$/.test(body.session_id)) return reply({ error: "session" }, 400)
      const s = await stripe(`checkout/sessions/${body.session_id}`, key)
      if (s.client_reference_id !== user.id) return reply({ error: "session" }, 403)
      if (s.payment_status !== "paid") return reply({ paid: false })
      const { error } = await admin.rpc("kz_mark_paid", { p_user: user.id, p_session: s.id, p_amount: s.amount_total, p_currency: s.currency })
      if (error) throw error
      return reply({ paid: true })
    }

    // Déjà payé : rien à faire
    const { data: p } = await admin.from("profiles").select("paid_at").eq("id", user.id).single()
    if (p?.paid_at) return reply({ already: true })

    // Le droit de rétractation ne tombe qu'avec un accord exprès (art. L221-28 du Code de la consommation)
    if (body.consent !== true) return reply({ error: "consentement" }, 400)

    const back = origin && ALLOWED.some(r => r.test(origin)) ? origin : SITE
    const form = new URLSearchParams({
      mode: "payment",
      locale: "fr",
      client_reference_id: user.id,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "eur",
      "line_items[0][price_data][unit_amount]": String(PRICE_CENTS),
      "line_items[0][price_data][product_data][name]": "StudySeal · accès à vie",
      "line_items[0][price_data][product_data][description]": "Paiement unique, sans abonnement.",
      "metadata[user_id]": user.id,
      "metadata[renonciation_retractation]": new Date().toISOString(),
      "payment_intent_data[metadata][user_id]": user.id,
      success_url: `${back}/payer/merci?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${back}/payer`,
    })
    if (user.email) form.set("customer_email", user.email)
    const s = await stripe("checkout/sessions", key, form)
    return reply({ url: s.url })
  } catch (e) {
    console.error(e)
    return reply({ error: "stripe" }, 502)
  }
})
