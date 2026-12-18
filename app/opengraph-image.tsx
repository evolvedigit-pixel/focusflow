import { ImageResponse } from "next/og"
import { kanzenLogoDataUri } from "@/lib/brand-svg"

export const alt = "Kanzen — Révise 50 minutes, plante un érable."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 70,
          padding: "80px", color: "#1c1e1a", fontFamily: "sans-serif",
          background: "#f3f0e7",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 800, marginBottom: 40 }}>
            kanzen
          </div>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 900, lineHeight: 1.05, letterSpacing: -3 }}>Révise 50 minutes.</div>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 900, lineHeight: 1.05, letterSpacing: -3, color: "#2d6a4c" }}>Plante un érable.</div>
          <div style={{ marginTop: 36, fontSize: 30, color: "#5a5e55" }}>
            L'app de révision où chaque session fait pousser ton jardin
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={kanzenLogoDataUri()} width={300} height={300} alt="" />
      </div>
    ),
    size,
  )
}
