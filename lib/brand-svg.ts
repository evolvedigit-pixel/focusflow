// Logo StudySeal : un S tracé en deux gestes qui s'emboîtent (réviser, puis sceller),
// dans une tuile au dégradé vermillon → orange de la page d'accueil.
// Version brute en SVG (repère 100 × 100) pour les icônes et les images générées.

export const LOGO = {
  seal: "#d42f0b",          // vermillon de la marque
  ink: "#fff",              // le S
  dark: "#121110",          // tuile noire (sur fond vermillon)
  grad: ["#c4280a", "#e5420f", "#ff8a2a"] as const,
  // Les deux gestes du S (épaisseur 10.4, bouts arrondis)
  top: "M64.11 33.93 C60.75 29.23 55.71 27.21 49.66 27.21 C41.6 27.21 35.89 31.91 35.89 39.3 C35.89 44.68 39.25 47.03 44.62 48.88",
  bottom: "M55.37 52.41 C60.75 54.25 64.78 56.77 64.78 62.15 C64.78 69.54 58.06 73.57 50 73.57 C43.28 73.57 37.91 70.88 34.55 66.18",
  stroke: 10.4,
  radius: 24, // arrondi de la tuile (sur 100)
}

const gradDef = (id: string) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">` +
  `<stop offset="0" stop-color="${LOGO.grad[0]}"/><stop offset=".55" stop-color="${LOGO.grad[1]}"/><stop offset="1" stop-color="${LOGO.grad[2]}"/>` +
  `</linearGradient></defs>`

const sPaths = (color: string) =>
  `<path d="${LOGO.top}" fill="none" stroke="${color}" stroke-width="${LOGO.stroke}" stroke-linecap="round"/>` +
  `<path d="${LOGO.bottom}" fill="none" stroke="${color}" stroke-width="${LOGO.stroke}" stroke-linecap="round"/>`

/** La tuile arrondie + le S (pour une image sur fond transparent) */
export function markSvgInner(tone: "brand" | "dark" | "light" = "brand") {
  const fill = tone === "brand" ? "url(#ssg)" : tone === "dark" ? LOGO.dark : "#fff"
  const s = tone === "light" ? LOGO.seal : LOGO.ink
  return (tone === "brand" ? gradDef("ssg") : "") +
    `<rect x="3" y="3" width="94" height="94" rx="${LOGO.radius}" fill="${fill}"/>` + sPaths(s)
}

/** Icône d'appli : carré plein (iOS et Android arrondissent eux-mêmes), S agrandi au centre */
export function brandLogoSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">${gradDef("ssg")}` +
    `<rect width="100" height="100" fill="url(#ssg)"/>` +
    `<g transform="translate(50 50) scale(.9) translate(-50 -50)">${sPaths(LOGO.ink)}</g></svg>`
}

export function brandLogoDataUri() {
  return `data:image/svg+xml;base64,${Buffer.from(brandLogoSvg()).toString("base64")}`
}

/** La tuile seule sur fond transparent (image de partage) */
export function brandMarkDataUri(tone: "brand" | "dark" | "light" = "brand") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">${markSvgInner(tone)}</svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
}
