import { ImageResponse } from "next/og"

export const alt = "FocusFlow — Révise mieux, pas plus."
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
          <svg width="72" height="72" viewBox="0 0 64 64">
            <rect width="64" height="64" rx="16" fill="#6d28d9" />
            <circle cx="32" cy="32" r="17" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="6" />
            <circle cx="32" cy="32" r="17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeDasharray="80 107" transform="rotate(-90 32 32)" />
            <circle cx="32" cy="32" r="4.5" fill="#22d3ee" />
          </svg>
          <div style={{ fontSize: 44, fontWeight: 800 }}>FocusFlow</div>
        </div>
        <div style={{ display: "flex", fontSize: 96, fontWeight: 900, lineHeight: 1.05, letterSpacing: -3 }}>Révise mieux,</div>
        <div style={{ display: "flex", fontSize: 96, fontWeight: 900, lineHeight: 1.05, letterSpacing: -3, color: "#c4b5fd" }}>pas plus.</div>
        <div style={{ marginTop: 40, fontSize: 30, color: "rgba(255,255,255,0.6)" }}>
          L'app de révision gamifiée pour étudiants · Gratuite
        </div>
      </div>
    ),
    size,
  )
}
