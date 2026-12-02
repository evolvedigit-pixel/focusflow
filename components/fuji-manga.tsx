// Mont Fuji façon manga : silhouette concave, cratère, neige qui descend dans les ravines,
// encrage, ombrage en aplats + trame, nuages stylisés et forêt de pins au pied.
// Dessiné dans un repère 1000 × 600, centré en x = 500 (sommet vers y = 328).

const PALETTES = {
  day: { lit: "#c3acdf", shade: "#9a82c4", snow: "#ffffff", snowShade: "#ddd3f1", ink: "#4a3366", cloud: "#ffffff", cloudInk: "#c9a9c9", forest: "#7f6aa3", forest2: "#6b5690" },
  night: { lit: "#4a2b66", shade: "#2f1b48", snow: "#efe4f1", snowShade: "#a996c4", ink: "#140a20", cloud: "#3a2550", cloudInk: "#5c4278", forest: "#1d1130", forest2: "#170d27" },
}

const BODY = "M468 332 L478 327 L488 331 L497 326 L506 330 L516 326 L532 332 C 570 376, 672 482, 960 600 L40 600 C 328 482, 430 376, 468 332 Z"
// La lumière vient de la gauche : face droite à l'ombre
const SHADOW = "M506 330 L516 326 L532 332 C 570 376, 672 482, 960 600 L640 600 C 600 520, 560 430, 520 372 C 512 360, 508 345, 506 330 Z"

// [centre x, bout de la coulée y, demi-largeur]
const FINGERS: [number, number, number][] = [[350,450,14],[381,436,12],[408,470,16],[436,452,11],[462,494,17],[490,462,12],[514,500,16],[541,458,13],[566,482,15],[596,446,12],[628,456,14]]
const base = (x: number) => 410 + Math.abs(x - 500) * 0.2 + Math.sin(x * 0.11) * 5
let EDGE = `L330 ${base(330) + 8}`
for (const [xc, tip, hw] of FINGERS) {
  const b = base(xc)
  EDGE += ` L${xc - hw} ${b} C ${xc - hw * .55} ${b + (tip - b) * .55}, ${xc - hw * .45} ${tip - 2}, ${xc} ${tip} C ${xc + hw * .45} ${tip - 2}, ${xc + hw * .55} ${b + (tip - b) * .55}, ${xc + hw} ${b}`
}
EDGE += ` L670 ${base(670) + 8}`
const SNOW = `M300 300 L300 ${base(300) + 8} ${EDGE} L700 ${base(700) + 8} L700 300 Z`
const SNOW_LINE = `M300 ${base(300) + 8} ${EDGE} L700 ${base(700) + 8}`

const RAVINES = [
  "M478 330 C 470 380, 455 430, 436 452", "M490 330 C 484 390, 470 450, 462 494",
  "M503 330 C 506 390, 512 450, 514 500", "M514 329 C 528 390, 552 440, 566 482",
  "M470 333 C 448 375, 425 420, 408 470", "M526 331 C 550 375, 585 410, 596 446",
]
const ROCK_LINES = [
  "M436 452 C 410 500, 370 555, 330 600", "M462 494 C 456 535, 448 570, 442 600",
  "M514 500 C 522 540, 540 572, 560 600", "M566 482 C 596 525, 640 566, 690 600",
  "M408 470 C 368 512, 300 560, 230 600", "M596 446 C 640 495, 724 556, 800 600",
]
let HATCH = ""
for (let i = 0; i < 18; i++) HATCH += `M${150 + i * 16} ${590 - (i % 3) * 6} l14 -22 `

function forestPath(top: number, step: number, seed: number, minH: number, varH: number) {
  let d = `M-300 600 L-300 ${top}`
  for (let x = -300; x <= 1300; x += step) {
    const h = minH + ((Math.abs(x) * seed) % varH)
    d += ` L${x + step / 2} ${top - h} L${x + step} ${top}`
  }
  return d + " L1300 600 Z"
}
const FOREST = forestPath(572, 14, 37, 14, 19)
const FOREST2 = forestPath(586, 11, 53, 9, 13)

const CLOUD = "M0 20 C 0 8, 14 2, 26 8 C 30 -6, 54 -8, 62 4 C 72 -4, 92 0, 94 14 C 108 12, 118 20, 116 30 L0 30 Z"

export function FujiManga({ day, uid }: { day: boolean; uid: string }) {
  const c = day ? PALETTES.day : PALETTES.night
  const body = `${uid}Body`, shadow = `${uid}Shadow`, tone = `${uid}Tone`, lit = `${uid}Lit`
  return (
    <g>
      <defs>
        <clipPath id={body}><path d={BODY} /></clipPath>
        <clipPath id={shadow}><path d={SHADOW} /></clipPath>
        <pattern id={tone} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="3.5" cy="3.5" r="1.25" fill={c.ink} />
        </pattern>
        <linearGradient id={lit} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.lit} /><stop offset="1" stopColor={c.shade} /></linearGradient>
      </defs>
      {/* Roche, ombre et trame */}
      <path d={BODY} fill={`url(#${lit})`} />
      <path d={SHADOW} fill={c.shade} />
      <g clipPath={`url(#${shadow})`}><rect x="480" y="300" width="520" height="300" fill={`url(#${tone})`} opacity={day ? .16 : .35} /></g>
      <g clipPath={`url(#${body})`}>
        <path d={HATCH} stroke={c.ink} strokeWidth="1.1" opacity={day ? .22 : .35} fill="none" />
        {ROCK_LINES.map(d => <path key={d} d={d} fill="none" stroke={c.ink} strokeWidth="1.2" opacity={day ? .28 : .4} strokeLinecap="round" />)}
        {/* Neige, éclairée puis à l'ombre */}
        <path d={SNOW} fill={c.snow} />
        <g clipPath={`url(#${shadow})`}><path d={SNOW} fill={c.snowShade} /></g>
        {RAVINES.map(d => <path key={d} d={d} fill="none" stroke={c.ink} strokeWidth="1.3" opacity={day ? .35 : .5} strokeLinecap="round" />)}
        <path d={SNOW_LINE} fill="none" stroke={c.ink} strokeWidth="1.6" strokeLinejoin="round" opacity={day ? .55 : .7} />
      </g>
      {/* Encrage de la silhouette */}
      <path d={BODY} fill="none" stroke={c.ink} strokeWidth="2.6" strokeLinejoin="round" opacity={day ? .7 : .85} />
      {/* Nuages stylisés */}
      {([[250, 478, 1.15], [610, 500, 1.35], [790, 452, .85]] as const).map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d={CLOUD} fill={c.cloud} stroke={c.cloudInk} strokeWidth="1.6" />
          <path d="M26 8 C 30 14, 36 16, 42 15 M62 4 C 62 10, 66 14, 72 15" fill="none" stroke={c.cloudInk} strokeWidth="1.4" strokeLinecap="round" />
        </g>
      ))}
      {/* Forêt de pins */}
      <path d={FOREST} fill={c.forest} />
      <path d={FOREST2} fill={c.forest2} />
    </g>
  )
}
