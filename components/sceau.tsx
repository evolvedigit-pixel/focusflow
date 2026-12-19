"use client"

// Le langage visuel de StudySeal dans l'appli :
//   · la mémoire est une encre qui s'efface (barres « encre »),
//   · un chapitre ancré pour longtemps reçoit un sceau vermillon (comme le logo).

import { useId } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { cn } from "@/lib/utils"

/** Deux lettres pour le tampon : « Suites numériques » → « SN », « Logarithme » → « LO » */
export function sealLetters(name: string) {
  const SKIP = new Set(["la", "le", "les", "l", "un", "une", "du", "de", "des", "d", "et", "en", "au", "aux", "à"])
  const words = name.replace(/[^\p{L}\p{N}\s'’-]/gu, " ").split(/[\s'’-]+/)
    .filter(w => w && !SKIP.has(w.toLowerCase()))
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return (words[0] ?? name).slice(0, 2).toUpperCase()
}

/**
 * Le sceau d'un chapitre. Scellé : carré vermillon, lettres crème, légèrement penché.
 * Pas encore : un emplacement en pointillés, qui attend son tampon.
 */
export function ChapterSeal({ name, sealed, size = 40, stamp = false, className }:
  { name: string; sealed: boolean; size?: number; stamp?: boolean; className?: string }) {
  const reduce = useReducedMotion()
  const letters = sealLetters(name)
  if (!sealed) {
    return (
      <span aria-hidden className={cn("inline-flex flex-shrink-0 items-center justify-center rounded-[22%] border-2 border-dashed border-line-strong font-display font-bold text-ink-2", className)}
        style={{ width: size, height: size, fontSize: size * 0.34 }}>{letters}</span>
    )
  }
  return (
    <motion.span aria-hidden
      initial={stamp && !reduce ? { scale: 1.9, opacity: 0, rotate: -14 } : false}
      animate={{ scale: 1, opacity: 1, rotate: -5 }}
      transition={{ type: "spring", stiffness: 520, damping: 18 }}
      className={cn("relative inline-flex flex-shrink-0 items-center justify-center rounded-[22%] bg-[var(--seal-stamp)] font-display font-bold text-[#fff8ee] shadow-[0_1px_0_rgba(0,0,0,.08)]", className)}
      style={{ width: size, height: size, fontSize: size * 0.36, letterSpacing: "0.02em" }}>
      <span className="absolute inset-[9%] rounded-[16%] border-[1.5px] border-[#fff8ee]/70" />
      <span className="relative">{letters}</span>
    </motion.span>
  )
}

/** Jauge « prêt le jour J » : un anneau qui se remplit, le chiffre au centre */
export function ReadinessRing({ pct, size = 132, label = "prêt le jour J", tone }:
  { pct: number; size?: number; label?: string; tone?: "brand" | "gold" | "fade" }) {
  const reduce = useReducedMotion()
  const r = 44, c = 2 * Math.PI * r
  const t = tone ?? (pct >= 70 ? "brand" : pct >= 40 ? "gold" : "fade")
  const gid = useId().replace(/:/g, "")
  const color = t === "brand" ? `url(#${gid})` : t === "gold" ? "var(--gold)" : "var(--ink-2)"
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${pct} % ${label}`}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffb02e" /><stop offset=".55" stopColor="#e0380d" /><stop offset="1" stopColor="#b8260a" /></linearGradient></defs>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="8" />
        <motion.circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: reduce ? c * (1 - pct / 100) : c }}
          animate={{ strokeDashoffset: c * (1 - pct / 100) }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display font-bold leading-none text-ink" style={{ fontSize: size * 0.27 }}>{pct}<span style={{ fontSize: size * 0.14 }}>&nbsp;%</span></span>
        <span className="mt-1 max-w-[70%] text-[11px] font-bold leading-tight text-ink-2">{label}</span>
      </div>
    </div>
  )
}

/** Barre d'encre : pleine et foncée quand le chapitre est retenu, pâle quand il s'efface */
export function InkBar({ r, className }: { r: number; className?: string }) {
  const pct = Math.round(r * 100)
  const tone = r >= 0.8 ? "bg-brand" : r >= 0.5 ? "bg-gold" : "bg-ink-fade"
  return (
    <span className={cn("block h-1.5 overflow-hidden rounded-full bg-line", className)}>
      <span className={cn("block h-full rounded-full transition-[width] duration-700", tone)} style={{ width: `${Math.max(r > 0 ? 4 : 0, pct)}%` }} />
    </span>
  )
}
