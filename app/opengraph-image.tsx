import { ImageResponse } from "next/og"
import { brandMarkDataUri } from "@/lib/brand-svg"

export const alt = "StudySeal — Révise ce que tu oublies. Le planning de révision qui calcule ce que tu es en train d'oublier."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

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
        <img src={brandMarkDataUri("light")} width={260} height={260} alt="" />
      </div>
    ),
    size,
  )
}
