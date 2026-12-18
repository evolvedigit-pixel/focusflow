// Logo Kanzen : un K qui pousse comme une jeune pousse.
// La haste est la tige, la branche du haut est une feuille, celle du bas reste un trait.
// Version brute en SVG pour les images générées (icônes, image de partage).

export const LOGO = {
  bg: "#1f7a52",
  leaf: "#ffb3c7",
  ink: "#ffffff",
  stem: "M34 22 V78",
  leafPath: "M40 55 C45 35 57 25 76 22 C74 41 61 53 40 55 Z",
  rib: "M44 51 C54 42 62 34 70 28",
  arm: "M46 58 L68 79",
}

export function kanzenLogoSvg(rounded = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
<rect width="100" height="100" rx="${rounded ? 22 : 0}" fill="${LOGO.bg}"/>
<path d="${LOGO.leafPath}" fill="${LOGO.leaf}"/>
<path d="${LOGO.rib}" stroke="${LOGO.bg}" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".55"/>
<path d="${LOGO.stem} ${LOGO.arm}" stroke="${LOGO.ink}" stroke-width="11" stroke-linecap="round" fill="none"/>
</svg>`
}

export function kanzenLogoDataUri(rounded = true) {
  return `data:image/svg+xml;base64,${Buffer.from(kanzenLogoSvg(rounded)).toString("base64")}`
}
