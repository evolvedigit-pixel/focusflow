import { LOGO } from "@/lib/brand-svg"

// Logo Kanzen : le sceau. « Kanzen » veut dire « complet » : le tampon du travail revu.
// En dessous de 28 px, l'anneau fin disparaît et le K s'épaissit pour rester lisible.

export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  const small = size < 28
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill={LOGO.seal} />
      {!small && <circle cx="50" cy="50" r="40.5" fill="none" stroke={LOGO.ink} strokeWidth="2.6" />}
      <path d={LOGO.k} fill="none" stroke={LOGO.ink} strokeWidth={small ? 9 : 7.2} strokeLinecap="round" strokeLinejoin="round" />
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
