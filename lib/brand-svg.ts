// Logo StudySeal : le sceau.
// Le tampon qui valide un chapitre revu au bon moment : un disque vermillon,
// un anneau intérieur et un S tracé d'un seul geste. Version brute en SVG pour les images générées.

export const LOGO = {
  seal: "#d42f0b",   // vermillon du sceau
  ink: "#fff8ee",    // crème du site
  paper: "#fff8ee",
  s: "M60.5 37.5 C58 34 54.5 32 50 32 C44 32 40 35.5 40 40.5 C40 46.5 45.5 48.2 50.5 49.6 C56 51.2 61 53.5 61 59.5 C61 65 56.5 68 50 68 C45 68 41 65.8 38.8 62",
}

/** Le sceau seul ; `small` retire l'anneau fin pour les très petites tailles */
export function sealSvgInner(small = false) {
  return `<circle cx="50" cy="50" r="48" fill="${LOGO.seal}"/>` +
    (small ? "" : `<circle cx="50" cy="50" r="40.5" fill="none" stroke="${LOGO.ink}" stroke-width="2.6"/>`) +
    `<path d="${LOGO.s}" fill="none" stroke="${LOGO.ink}" stroke-width="${small ? 9 : 7.2}" stroke-linecap="round" stroke-linejoin="round"/>`
}

/** Icône d'appli : fond crème plein, sceau centré dans la zone sûre (80 %) */
export function brandLogoSvg(_rounded = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
<rect width="100" height="100" fill="${LOGO.paper}"/>
<g transform="translate(50 50) scale(.78) translate(-50 -50)">${sealSvgInner()}</g>
</svg>`
}

export function brandLogoDataUri(rounded = true) {
  return `data:image/svg+xml;base64,${Buffer.from(brandLogoSvg(rounded)).toString("base64")}`
}

/** Le sceau seul sur fond transparent (image de partage) */
export function brandSealDataUri() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">${sealSvgInner()}</svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
}
