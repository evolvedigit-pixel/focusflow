import { ImageResponse } from "next/og"
import { kanzenLogoDataUri } from "@/lib/brand-svg"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

// L'icône iPhone : iOS arrondit lui-même les coins, donc on envoie un carré plein
export default function AppleIcon() {
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={kanzenLogoDataUri(false)} width={180} height={180} alt="" />,
    size,
  )
}
