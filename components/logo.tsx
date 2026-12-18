import { LOGO } from "@/lib/brand-svg"

// Logo Kanzen : un K qui pousse. La tige, une feuille, un trait.

export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect width="100" height="100" rx="22" fill={LOGO.bg} />
      <path d={LOGO.leafPath} fill={LOGO.leaf} />
      {size >= 28 && <path d={LOGO.rib} stroke={LOGO.bg} strokeWidth="2.4" strokeLinecap="round" fill="none" opacity=".55" />}
      <path d={`${LOGO.stem} ${LOGO.arm}`} stroke={LOGO.ink} strokeWidth={size < 28 ? 13 : 11} strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function Logo({ size = 36, textClassName = "text-lg" }: { size?: number; textClassName?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <span className={`font-display font-bold tracking-tight text-ink ${textClassName}`}>kanzen</span>
    </span>
  )
}
