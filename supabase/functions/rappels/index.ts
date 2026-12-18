// Rappel quotidien de StudySeal.
// Appelée chaque heure par pg_cron (voir supabase/migrations/20261207_rappels.sql).
// Envoie une notification aux élèves dont c'est l'heure de rappel et qui n'ont pas encore révisé.
import webpush from "npm:web-push@3.6.7"
import { createClient } from "npm:@supabase/supabase-js@2"

const SITE = "https://focusflow-omega-roan.vercel.app"

type Due = { user_id: string; streak: number; endpoint: string; p256dh: string; auth: string }

function message(streak: number) {
  if (streak >= 2) return {
    title: `Ta série de ${streak} jours t'attend`,
    body: "Une session de 25 min suffit pour la garder. On s'y met ?",
  }
  if (streak === 1) return {
    title: "Ne lâche pas ta série",
    body: "Hier tu as révisé. Une session aujourd'hui et ça fait 2 jours de suite.",
  }
  return {
    title: "C'est l'heure de réviser",
    body: "25 minutes de focus, et ta journée compte.",
  }
}

Deno.serve(async (req) => {
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  })

  // Clés et secret rangés dans le coffre-fort Supabase (Vault)
  const { data: cfg, error: cfgError } = await supabase.rpc("ff_push_config")
  if (cfgError) return new Response(JSON.stringify({ error: cfgError.message }), { status: 500 })
  const secret = cfg?.reminder_secret as string | undefined
  if (!secret || req.headers.get("x-kanzen-secret") !== secret) {
    return new Response("interdit", { status: 403 })
  }

  // Premier lancement : création des clés de notification (une seule fois)
  let pub = cfg?.vapid_public as string | undefined
  let priv = cfg?.vapid_private as string | undefined
  if (!pub || !priv) {
    const keys = webpush.generateVAPIDKeys()
    const { error } = await supabase.rpc("ff_push_store_keys", { p_public: keys.publicKey, p_private: keys.privateKey })
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })
    const { data: again } = await supabase.rpc("ff_push_config")
    pub = again?.vapid_public; priv = again?.vapid_private
  }
  webpush.setVapidDetails(SITE, pub!, priv!)

  const { data, error } = await supabase.rpc("ff_due_reminders")
  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })

  let sent = 0, failed = 0, dropped = 0
  await Promise.all(((data ?? []) as Due[]).map(async (d) => {
    const payload = JSON.stringify({ ...message(d.streak), url: "/focus", tag: "kanzen-rappel" })
    try {
      await webpush.sendNotification(
        { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
        payload,
        { TTL: 3 * 3600, urgency: "normal" },
      )
      sent++
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode
      if (status === 404 || status === 410) {
        await supabase.rpc("ff_drop_push", { p_endpoint: d.endpoint })
        dropped++
      } else {
        failed++
        console.error("envoi impossible", status, (e as Error).message)
      }
    }
  }))

  return new Response(JSON.stringify({ sent, failed, dropped }), { headers: { "Content-Type": "application/json" } })
})
