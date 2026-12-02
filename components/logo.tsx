"use client"

import { useId } from "react"

// Logo FocusFlow : un anneau de timer (le focus) qui laisse une traînée (le flow).

export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  const id = `ffLogo${useId().replace(/:/g, "")}`
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#4f46e5" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id})`} />
      {/* anneau de fond */}
      <circle cx="32" cy="32" r="17" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="6" />
      {/* progression du timer : 3/4 de tour */}
      <circle cx="32" cy="32" r="17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round"
        strokeDasharray="80 107" transform="rotate(-90 32 32)" />
      {/* point de focus */}
      <circle cx="32" cy="32" r="4.5" fill="#22d3ee" />
    </svg>
  )
}

export function Logo({ size = 36, textClassName = "text-lg" }: { size?: number; textClassName?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className={`font-bold tracking-tight text-white ${textClassName}`} style={{ fontFamily: "var(--font-sora),sans-serif" }}>
        Focus<span className="text-violet-300">Flow</span>
      </span>
    </span>
  )
}
