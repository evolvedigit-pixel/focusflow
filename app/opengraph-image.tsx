import { ImageResponse } from "next/og"
import { LOGO } from "@/lib/brand-svg"

export const alt = "StudySeal — Révise ce que tu oublies. Le planning de révision qui calcule ce que tu es en train d'oublier."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

// Le sceau en négatif (blanc sur le dégradé vermillon de la page d'accueil)
function sealOnRed() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">` +
    `<circle cx="50" cy="50" r="48" fill="#fff"/>` +
    `<circle cx="50" cy="50" r="40.5" fill="none" stroke="${LOGO.seal}" stroke-width="2.6"/>` +
    `<path d="${LOGO.s}" fill="none" stroke="${LOGO.seal}" stroke-width="7.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 64,
          padding: "80px", color: "#fff", fontFamily: "sans-serif",
          background: "linear-gradient(160deg, #9c1b05 0%, #c4280a 30%, #d42f0b 50%, #e5420f 70%, #ff8a2a 100%)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 800, marginBottom: 40, letterSpacing: -1 }}>StudySeal</div>
          <div style={{ display: "flex", fontSize: 80, fontWeight: 900, lineHeight: 1.02, letterSpacing: -3 }}>Révise ce que</div>
          <div style={{ display: "flex", fontSize: 80, fontWeight: 900, lineHeight: 1.02, letterSpacing: -3 }}>
            tu&nbsp;<span style={{ color: "#ffd400" }}>oublies.</span>
          </div>
          <div style={{ marginTop: 36, fontSize: 30, lineHeight: 1.35, color: "rgba(255,255,255,.88)" }}>
            Le planning de révision qui calcule les chapitres qui s&apos;effacent de ta mémoire. Sans IA. 5 € à vie.
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={sealOnRed()} width={280} height={280} alt="" />
      </div>
    ),
    size,
  )
}
