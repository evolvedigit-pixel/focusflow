// Citations originales, courtes et en tutoiement.

export type QuoteTheme = "discipline" | "examens" | "procrastination" | "regularite" | "fierte"

export const QUOTES: { text: string; theme: QuoteTheme }[] = [
  { theme: "discipline",      text: "La motivation te fait commencer. La discipline te fait finir." },
  { theme: "discipline",      text: "Revoir un peu chaque soir tient mieux que tout relire la veille." },
  { theme: "discipline",      text: "Tu ne te sentiras jamais prêt. Lance le timer quand même." },
  { theme: "discipline",      text: "Fatigué ? Fais 5 minutes. Souvent, ça suffit pour lancer le reste." },
  { theme: "examens",         text: "Le jour de l'exam, tu récoltes ce que tu as semé ce soir." },
  { theme: "examens",         text: "Chaque session d'aujourd'hui, c'est un point de stress en moins le jour J." },
  { theme: "examens",         text: "Ce que tu revois ce soir, tu n'auras pas à le réapprendre la veille de l'exam." },
  { theme: "procrastination", text: "25 minutes. C'est tout ce qu'on te demande." },
  { theme: "procrastination", text: "Le plus dur, c'est les 5 premières minutes. Tu les as déjà presque faites." },
  { theme: "procrastination", text: "Ton téléphone peut attendre. Ton diplôme, non." },
  { theme: "regularite",      text: "Une heure par jour bat une nuit blanche par semaine." },
  { theme: "regularite",      text: "Un soir manqué ne casse rien. Tu reprends demain, simplement." },
  { theme: "regularite",      text: "Pas besoin d'être brillant. Il faut juste être là tous les jours." },
  { theme: "fierte",          text: "Une session courte compte autant qu'une longue qu'on ne fait pas." },
  { theme: "fierte",          text: "Tu ne travailles pas pour une note. Tu travailles pour la personne que tu deviens." },
]

export type QuoteContext = {
  hour: number
  streak: number
  practicedToday: boolean
  sessionsToday: number
}

/** Message adapté au moment, ou null si une citation classique convient mieux */
export function contextualMessage(c: QuoteContext): { text: string; emoji: string; tone: "alert" | "praise" | "info" } | null {
  const hoursLeft = 24 - c.hour
  if (c.streak > 0 && !c.practicedToday && c.hour >= 18) {
    return {
      emoji: "🔥", tone: "alert",
      text: `Ta série de ${c.streak} jour${c.streak > 1 ? "s" : ""} tient encore ${hoursLeft} h. Une session de 25 min suffit pour la garder.`,
    }
  }
  if (c.sessionsToday >= 3) {
    return { emoji: "🏆", tone: "praise", text: `${c.sessionsToday} sessions aujourd'hui. Belle journée de travail.` }
  }
  if (c.sessionsToday >= 1 && c.hour >= 12) {
    return { emoji: "✅", tone: "praise", text: "Série du jour validée. Le reste de la journée est à toi." }
  }
  if (!c.practicedToday && c.hour < 10) {
    return { emoji: "☀️", tone: "info", text: "Une session ce matin, et ce soir sera plus léger." }
  }
  if (c.streak >= 7 && !c.practicedToday) {
    return { emoji: "⚡", tone: "info", text: `${c.streak} jours d'affilée : ton bonus d'XP est actif.` }
  }
  return null
}
