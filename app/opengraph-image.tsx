import { ImageResponse } from "next/og"
import { kanzenLogoDataUri } from "@/lib/brand-svg"

export const alt = "Kanzen — Révise mieux, pas plus."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 70,
          padding: "80px", color: "white", fontFamily: "sans-serif",
          background: "radial-gradient(circle at 15% 0%, #4c1d95 0%, #09090b 60%), #09090b",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 800, marginBottom: 40 }}>
            Kan<span style={{ color: "#f9a8d4" }}>zen</span>
          </div>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 900, lineHeight: 1.05, letterSpacing: -3 }}>Révise mieux,</div>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 900, lineHeight: 1.05, letterSpacing: -3, color: "#c4b5fd" }}>pas plus.</div>
          <div style={{ marginTop: 36, fontSize: 30, color: "rgba(255,255,255,0.6)" }}>
            L'app de révision gamifiée pour étudiants · Gratuite
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={kanzenLogoDataUri()} width={300} height={300} alt="" />
      </div>
    ),
    size,
  )
}
