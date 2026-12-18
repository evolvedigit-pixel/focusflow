import { ImageResponse } from "next/og"
import { kanzenSealDataUri } from "@/lib/brand-svg"

export const alt = "Kanzen — Ne révise plus au hasard. Revois ce que tu oublies."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 70,
          padding: "80px", color: "#2b2118", fontFamily: "sans-serif",
          background: "#fff8ee",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 800, marginBottom: 40 }}>
            kanzen
          </div>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 900, lineHeight: 1.05, letterSpacing: -3 }}>Ne révise plus au hasard.</div>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 900, lineHeight: 1.05, letterSpacing: -3, color: "#1f7a52" }}>Revois ce que tu oublies.</div>
          <div style={{ marginTop: 36, fontSize: 30, color: "#6b5a4a" }}>
            Kanzen calcule les chapitres qui s'effacent de ta mémoire et te dit quoi revoir chaque soir.
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={kanzenSealDataUri()} width={300} height={300} alt="" />
      </div>
    ),
    size,
  )
}
