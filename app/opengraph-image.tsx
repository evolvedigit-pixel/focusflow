import { ImageResponse } from "next/og"

export const alt = "FocusFlow — Maîtrise ta concentration. Construis ta discipline."
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "radial-gradient(circle at 20% 0%, #3b1a6e 0%, #09090b 55%), #09090b",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 48 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 20,
              background: "linear-gradient(135deg,#7c3aed,#6366f1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 40,
              fontWeight: 900,
            }}
          >
            F
          </div>
          <div style={{ fontSize: 44, fontWeight: 800 }}>FocusFlow</div>
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 900, lineHeight: 1.1, letterSpacing: -2 }}>
          Maîtrise ta&nbsp;<span style={{ color: "#a78bfa" }}>concentration.</span>
        </div>
        <div style={{ display: "flex", fontSize: 76, fontWeight: 900, lineHeight: 1.1, letterSpacing: -2 }}>
          Construis ta&nbsp;<span style={{ color: "#fb923c" }}>discipline.</span>
        </div>
        <div style={{ marginTop: 40, fontSize: 30, color: "rgba(255,255,255,0.6)" }}>
          Pomodoro · XP et niveaux · Séries de jours · 100 % gratuit
        </div>
      </div>
    ),
    size,
  )
}
