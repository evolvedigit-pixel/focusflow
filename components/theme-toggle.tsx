"use client"

import { Sun, Moon, SunMoon } from "lucide-react"
import { useTheme, type ThemePref } from "@/lib/theme"
import { cn } from "@/lib/utils"

const OPTIONS: { id: ThemePref; label: string; icon: typeof Sun; hint: string }[] = [
  { id: "auto", label: "Auto", icon: SunMoon, hint: "Lever de soleil de 6 h à 18 h, Kyoto le soir" },
  { id: "day", label: "Jour", icon: Sun, hint: "Toujours le lever de soleil" },
  { id: "night", label: "Soir", icon: Moon, hint: "Toujours le crépuscule à Kyoto" },
]

/** Choix de l'ambiance : automatique selon l'heure, ou forcée */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { pref, setPref } = useTheme()
  return (
    <div role="radiogroup" aria-label="Ambiance"
      className={cn("flex rounded-xl border border-line bg-panel p-1", compact ? "gap-0.5" : "gap-1")}>
      {OPTIONS.map(o => (
        <button key={o.id} role="radio" aria-checked={pref === o.id} title={o.hint} onClick={() => setPref(o.id)}
          className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-lg transition-colors",
            compact ? "px-2 py-1.5 text-xs" : "px-4 py-2 text-sm",
            pref === o.id ? "bg-brand text-on-brand font-semibold" : "text-white/60 hover:text-white")}>
          <o.icon className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
          {o.label}
        </button>
      ))}
    </div>
  )
}
