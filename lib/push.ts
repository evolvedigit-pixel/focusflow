"use client"

// Rappel quotidien : abonnement du navigateur aux notifications (Web Push).
// L'envoi est fait chaque heure par la fonction Supabase « rappels ».
import { createClient } from "@/lib/supabase/client"

// Clé publique VAPID, lue dans le coffre-fort Supabase (la clé privée n'en sort jamais)
async function publicKey(): Promise<string> {
  const { data, error } = await createClient().rpc("push_public_key")
  if (error || !data) throw error ?? new Error("clé de notification absente")
  return data as string
}

export type PushSupport = "ok" | "ios-install" | "unsupported"

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
}
function isStandalone() {
  return window.matchMedia?.("(display-mode: standalone)").matches || (navigator as any).standalone === true
}

/** Le navigateur peut-il recevoir des notifications ? Sur iPhone, il faut d'abord installer l'app. */
export function pushSupport(): PushSupport {
  if (typeof window === "undefined") return "unsupported"
  const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window
  if (isIos() && !isStandalone()) return "ios-install"
  return ok ? "ok" : "unsupported"
}

function keyBytes(base64url: string) {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4)
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}

async function registration() {
  const reg = await navigator.serviceWorker.register("/sw.js")
  await navigator.serviceWorker.ready
  return reg
}

/** Demande la permission et abonne ce navigateur. Renvoie un message d'erreur, ou null si tout va bien. */
export async function enablePush(): Promise<string | null> {
  const support = pushSupport()
  if (support === "ios-install") return "Sur iPhone, ajoute d'abord StudySeal à l'écran d'accueil (bouton Partager, puis « Sur l'écran d'accueil »), puis active le rappel depuis l'app."
  if (support === "unsupported") return "Ce navigateur ne peut pas recevoir de notifications."
  const permission = await Notification.requestPermission()
  if (permission !== "granted") return "Les notifications sont bloquées. Autorise-les pour StudySeal dans les réglages de ton navigateur."
  try {
    const reg = await registration()
    let sub = await reg.pushManager.getSubscription()
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(await publicKey()) })
    const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
    const { error } = await createClient().rpc("save_push_subscription", {
      p_endpoint: json.endpoint, p_p256dh: json.keys.p256dh, p_auth: json.keys.auth,
    })
    if (error) throw error
    return null
  } catch (e) {
    console.error(e)
    return "Impossible d'activer les notifications sur cet appareil. Réessaie dans un instant."
  }
}

/** Désabonne ce navigateur */
export async function disablePush() {
  try {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js")
    const sub = await reg?.pushManager.getSubscription()
    if (sub) {
      await createClient().rpc("remove_push_subscription", { p_endpoint: sub.endpoint })
      await sub.unsubscribe()
    }
  } catch (e) { console.error(e) }
}

/** Ce navigateur est-il abonné ? */
export async function hasPush(): Promise<boolean> {
  try {
    if (pushSupport() !== "ok" || Notification.permission !== "granted") return false
    const reg = await navigator.serviceWorker.getRegistration("/sw.js")
    return !!(await reg?.pushManager.getSubscription())
  } catch { return false }
}

/** Notification d'essai, affichée tout de suite par ce navigateur */
export async function testNotification() {
  const reg = await registration()
  await reg.showNotification("StudySeal", {
    body: "C'est comme ça que ton rappel s'affichera.",
    icon: "/icons/192", tag: "kanzen-test",
  } as NotificationOptions)
}
