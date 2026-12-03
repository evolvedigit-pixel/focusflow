// Page où renvoyer l'élève après connexion (ex. : le lien d'invitation d'une salle).
// Seuls les chemins internes sont acceptés, pour éviter les redirections vers un autre site.
export function safeNext(raw: string | null | undefined, fallback = "/dashboard") {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback
  return raw
}

export function currentNext(fallback = "/dashboard") {
  if (typeof window === "undefined") return fallback
  return safeNext(new URLSearchParams(window.location.search).get("next"), fallback)
}
