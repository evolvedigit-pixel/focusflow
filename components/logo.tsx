"use client"

import { useId } from "react"

// Logo Kanzen : un K dont la branche devient une flèche qui monte vers le soleil,
// devant le mont Fuji, avec une branche de cerisier en fleurs.
// En dessous de 32 px, on affiche une version simplifiée (K + Fuji) pour rester lisible.

const PETALS: [number, number][] = [[0, -2.2], [2.1, -0.7], [1.3, 1.8], [-1.3, 1.8], [-2.1, -0.7]]

function Flower({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {PETALS.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={2.2} fill="#f9a8d4" />)}
      <circle r={0.9} fill="#be185d" />
    </g>
  )
}

export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  const uid = useId().replace(/:/g, "")
  const sky = `kzSky${uid}`, fuji = `kzFuji${uid}`, clip = `kzClip${uid}`
  const simple = size < 32

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2e1065" />
          <stop offset=".55" stopColor="#6d28d9" />
          <stop offset="1" stopColor="#c084fc" />
        </linearGradient>
        <linearGradient id={fuji} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4c1d95" />
          <stop offset="1" stopColor="#1e0b3d" />
        </linearGradient>
        <clipPath id={clip}><rect width="100" height="100" rx="24" /></clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="100" height="100" fill={simple ? "#6d28d9" : `url(#${sky})`} />
        {!simple && <circle cx="65" cy="45" r="15" fill="#fbcfe8" opacity=".4" />}
        {/* Mont Fuji */}
        <path d="M14 100 L52 60 Q55.5 56.5 59 56 L71 56 Q74.5 56.5 78 60 L116 100 Z" fill={simple ? "#2e1065" : `url(#${fuji})`} />
        <path d="M52.6 59.3 Q55.5 56.5 59 56 L71 56 Q74.5 56.5 77.4 59.3 L73 66.5 L69.5 62.5 L65 68 L60.5 62.5 L57 66.5 Z" fill="#fff" />
        {/* K qui monte */}
        <path d="M22 24 V72" stroke="#fff" strokeWidth={simple ? 12 : 9.5} strokeLinecap="round" />
        <path d="M25 51 L49 27" stroke="#fff" strokeWidth={simple ? 12 : 9.5} strokeLinecap="round" />
        {!simple && <path d="M37 26 H50 V39" fill="none" stroke="#fff" strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />}
        <path d="M34 47 L51 72" stroke={simple ? "#fff" : "#f472b6"} strokeWidth={simple ? 12 : 9.5} strokeLinecap="round" />
        {/* Branche de cerisier */}
        {!simple && (
          <>
            <path d="M104 12 C92 13 84 10 76 5 M90 12 C87 16 86 19 87 23" stroke="#3b1a2b" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <Flower x={96} y={11} s={1.2} />
            <Flower x={80} y={6} s={1.05} />
            <Flower x={87} y={23} s={1} />
            <g fill="#fbcfe8">
              <ellipse cx="74" cy="30" rx="1.6" ry="1" transform="rotate(30 74 30)" />
              <ellipse cx="90" cy="40" rx="1.5" ry=".9" transform="rotate(-20 90 40)" />
              <ellipse cx="60" cy="18" rx="1.4" ry=".9" transform="rotate(40 60 18)" />
              <ellipse cx="94" cy="58" rx="1.4" ry=".9" />
            </g>
          </>
        )}
      </g>
    </svg>
  )
}

export function Logo({ size = 36, textClassName = "text-lg" }: { size?: number; textClassName?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className={`font-bold tracking-tight text-white ${textClassName}`} style={{ fontFamily: "var(--font-sora),sans-serif" }}>
        Kan<span className="text-pink-300">zen</span>
      </span>
    </span>
  )
}
