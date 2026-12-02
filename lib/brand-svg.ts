// Logo Kanzen complet en SVG brut, pour les images générées (icône iPhone, image de partage).
const flower = (x: number, y: number, s: number) =>
  [[0, -2.2], [2.1, -0.7], [1.3, 1.8], [-1.3, 1.8], [-2.1, -0.7]]
    .map(([cx, cy]) => `<circle cx="${x + cx * s}" cy="${y + cy * s}" r="${2.2 * s}" fill="#f9a8d4"/>`).join("") +
  `<circle cx="${x}" cy="${y}" r="${0.9 * s}" fill="#be185d"/>`

export function kanzenLogoSvg(rounded = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
<defs>
<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e1065"/><stop offset=".55" stop-color="#6d28d9"/><stop offset="1" stop-color="#c084fc"/></linearGradient>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c1d95"/><stop offset="1" stop-color="#1e0b3d"/></linearGradient>
<clipPath id="c"><rect width="100" height="100" rx="${rounded ? 24 : 0}"/></clipPath>
</defs>
<g clip-path="url(#c)">
<rect width="100" height="100" fill="url(#s)"/>
<circle cx="65" cy="45" r="15" fill="#fbcfe8" opacity=".4"/>
<path d="M14 100 L52 60 Q55.5 56.5 59 56 L71 56 Q74.5 56.5 78 60 L116 100 Z" fill="url(#f)"/>
<path d="M52.6 59.3 Q55.5 56.5 59 56 L71 56 Q74.5 56.5 77.4 59.3 L73 66.5 L69.5 62.5 L65 68 L60.5 62.5 L57 66.5 Z" fill="#fff"/>
<path d="M22 24 V72 M25 51 L49 27" stroke="#fff" stroke-width="9.5" stroke-linecap="round"/>
<path d="M37 26 H50 V39" fill="none" stroke="#fff" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M34 47 L51 72" stroke="#f472b6" stroke-width="9.5" stroke-linecap="round"/>
<path d="M104 12 C92 13 84 10 76 5 M90 12 C87 16 86 19 87 23" stroke="#3b1a2b" stroke-width="2.4" fill="none" stroke-linecap="round"/>
${flower(96, 11, 1.2)}${flower(80, 6, 1.05)}${flower(87, 23, 1)}
<g fill="#fbcfe8"><ellipse cx="74" cy="30" rx="1.6" ry="1" transform="rotate(30 74 30)"/><ellipse cx="90" cy="40" rx="1.5" ry=".9" transform="rotate(-20 90 40)"/><ellipse cx="60" cy="18" rx="1.4" ry=".9" transform="rotate(40 60 18)"/><ellipse cx="94" cy="58" rx="1.4" ry=".9"/></g>
</g>
</svg>`
}

export function kanzenLogoDataUri(rounded = true) {
  return `data:image/svg+xml;base64,${Buffer.from(kanzenLogoSvg(rounded)).toString("base64")}`
}
