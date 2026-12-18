"use client"

import { Sun, Moon, SunMoon } from "lucide-react"
import { useTheme, type ThemePref } from "@/lib/theme"
import { cn } from "@/lib/utils"

const OPTIONS: { id: ThemePref; label: string; icon: typeof Sun; hint: string }[] = [
  { id: "auto", label: "Auto", icon: SunMoon, hint: "Clair de 6 h à 18 h, sombre le soir" },
  { id: "day", label: "Jour", icon: Sun, hint: "Toujours clair" },
  { id: "night", label: "Soir", icon: Moon, hint: "Toujours sombre" },
]

/** Choix de l'ambiance : automatique selon l'heure, ou forcée */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { pref, setPref } = useTheme()
  return (
    <div role="radiogroup" aria-label="Ambiance"
      className={cn("flex rounded-lg border border-line bg-surface p-1", compact ? "gap-0.5" : "gap-1")}>
      {OPTIONS.map(o => (
        <button key={o.id} role="radio" aria-checked={pref === o.id} title={o.hint} onClick={() => setPref(o.id)}
          className={cn("flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-md font-semibold transition-colors",
            compact ? "px-2 py-1.5 text-xs" : "px-4 py-2 text-sm",
            pref === o.id ? "bg-ink text-[var(--paper)]" : "text-ink-2 hover:text-ink")}>
          <o.icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
          {o.label}
        </button>
      ))}
    </div>
  )
}
