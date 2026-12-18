// Logo Kanzen : le sceau.
// « Kanzen » (完全) veut dire « complet » en japonais : le tampon qui valide un travail revu.
// Un disque vermillon, un anneau intérieur et un K dont le bras du haut remonte en courbe,
// comme la mémoire après chaque rappel. Version brute en SVG pour les images générées.

export const LOGO = {
  seal: "#c8401f",   // vermillon des sceaux japonais
  ink: "#fff8ee",    // crème du site
  paper: "#fff8ee",
  k: "M40.5 32 V68 M45.5 51 L61 68 M44 50 Q58.5 50 61 32",
}

/** Le sceau seul ; `small` retire l'anneau fin pour les très petites tailles */
export function sealSvgInner(small = false) {
  return `<circle cx="50" cy="50" r="48" fill="${LOGO.seal}"/>` +
    (small ? "" : `<circle cx="50" cy="50" r="40.5" fill="none" stroke="${LOGO.ink}" stroke-width="2.6"/>`) +
    `<path d="${LOGO.k}" fill="none" stroke="${LOGO.ink}" stroke-width="${small ? 9 : 7.2}" stroke-linecap="round" stroke-linejoin="round"/>`
}

/** Icône d'appli : fond crème plein, sceau centré dans la zone sûre (80 %) */
export function kanzenLogoSvg(_rounded = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
<rect width="100" height="100" fill="${LOGO.paper}"/>
<g transform="translate(50 50) scale(.78) translate(-50 -50)">${sealSvgInner()}</g>
</svg>`
}

export function kanzenLogoDataUri(rounded = true) {
  return `data:image/svg+xml;base64,${Buffer.from(kanzenLogoSvg(rounded)).toString("base64")}`
}

/** Le sceau seul sur fond transparent (image de partage) */
export function kanzenSealDataUri() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">${sealSvgInner()}</svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
}
