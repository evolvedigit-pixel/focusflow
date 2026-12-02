"use client"

import { MotionConfig } from "framer-motion"
import { useCalm } from "@/lib/calm"

/** Coupe les animations de mouvement quand le mode calme est activé dans les paramètres */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const { pref } = useCalm()
  return <MotionConfig reducedMotion={pref ? "always" : "user"}>{children}</MotionConfig>
}
