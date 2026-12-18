"use client"

// Accès à StudySeal : essai de 7 jours, puis 5 € une fois.

import { createClient } from "@/lib/supabase/client"

export type Access = { paid: boolean; trialEndsAt: string | null; daysLeft: number; hasAccess: boolean }

export async function getAccess(): Promise<Access | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await supabase.from("profiles").select("paid_at, trial_ends_at").eq("id", user.id).single()
  // En cas de panne, on ne bloque personne
  if (error || !data) return { paid: false, trialEndsAt: null, daysLeft: 7, hasAccess: true }
  const paid = !!data.paid_at
  const end = data.trial_ends_at ? Date.parse(data.trial_ends_at) : Date.now()
  const daysLeft = Math.max(0, Math.ceil((end - Date.now()) / 86_400_000))
  return { paid, trialEndsAt: data.trial_ends_at, daysLeft, hasAccess: paid || end > Date.now() }
}

type Result = { url?: string; already?: boolean; paid?: boolean; error?: string }

/** Appelle la fonction serveur « paiement » (Supabase Edge Function) */
export async function callPaiement(body: Record<string, unknown>): Promise<Result> {
  const supabase = createClient()
  const { data, error } = await supabase.functions.invoke("paiement", { body })
  if (error) {
    try { return await (error as { context?: Response }).context!.json() } catch { return { error: "reseau" } }
  }
  return data as Result
}
