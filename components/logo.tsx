import { useId } from "react"
import { LOGO } from "@/lib/brand-svg"

// Logo StudySeal : un S en deux gestes (réviser, puis sceller) dans une tuile au dégradé vermillon.
// tone="brand" : dégradé (par défaut) · "dark" : tuile noire, pour poser le logo sur du vermillon
// · "light" : tuile blanche et S vermillon.

type Tone = "brand" | "dark" | "light"

export function LogoMark({ size = 36, className = "", tone = "brand" }: { size?: number; className?: string; tone?: Tone }) {
  const id = useId().replace(/:/g, "")
  const fill = tone === "brand" ? `url(#ss${id})` : tone === "dark" ? LOGO.dark : "#fff"
  const s = tone === "light" ? LOGO.seal : LOGO.ink
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      {tone === "brand" && (
        <defs>
          <linearGradient id={`ss${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={LOGO.grad[0]} />
            <stop offset=".55" stopColor={LOGO.grad[1]} />
            <stop offset="1" stopColor={LOGO.grad[2]} />
          </linearGradient>
        </defs>
      )}
      <rect x="3" y="3" width="94" height="94" rx={LOGO.radius} fill={fill} />
      <path d={LOGO.top} fill="none" stroke={s} strokeWidth={LOGO.stroke} strokeLinecap="round" />
      <path d={LOGO.bottom} fill="none" stroke={s} strokeWidth={LOGO.stroke} strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ size = 36, textClassName = "text-lg", tone = "brand" }: { size?: number; textClassName?: string; tone?: Tone }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} tone={tone} />
      <span className={`font-display font-bold tracking-tight text-ink ${textClassName}`}>StudySeal</span>
    </span>
  )
}
