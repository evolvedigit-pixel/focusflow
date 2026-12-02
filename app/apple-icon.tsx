import { ImageResponse } from "next/og"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        background: "linear-gradient(135deg,#7c3aed,#4f46e5)" }}>
        <svg width="140" height="140" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="17" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="6" />
          <circle cx="32" cy="32" r="17" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round"
            strokeDasharray="80 107" transform="rotate(-90 32 32)" />
          <circle cx="32" cy="32" r="4.5" fill="#22d3ee" />
        </svg>
      </div>
    ),
    size,
  )
}
