"use client"

import { Leaf } from "lucide-react"
import { useCalm } from "@/lib/calm"
import { cn } from "@/lib/utils"

export function CalmToggle() {
  const { pref, setPref } = useCalm()
  return (
    <button onClick={() => setPref(!pref)} role="switch" aria-checked={pref}
      className="mt-4 flex w-full items-center gap-3 rounded-xl border border-line bg-panel px-4 py-3 text-left">
      <Leaf className="h-5 w-5 flex-shrink-0 text-brand" />
      <span className="flex-1">
        <span className="block text-sm font-semibold text-white">Mode calme</span>
        <span className="block text-xs text-white/65">Moins d'animations partout. Il s'active déjà tout seul pendant une session de focus.</span>
      </span>
      <span className={cn("relative h-6 w-11 flex-shrink-0 rounded-full transition-colors", pref ? "bg-brand" : "bg-white/20")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", pref ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  )
}
