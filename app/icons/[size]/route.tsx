import { ImageResponse } from "next/og"
import { kanzenLogoDataUri } from "@/lib/brand-svg"

// Icônes de l'appli installée (Android / ordinateur) : /icons/192 et /icons/512
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params
  const px = size === "512" ? 512 : 192
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={kanzenLogoDataUri(false)} width={px} height={px} alt="" />,
    { width: px, height: px, headers: { "Cache-Control": "public, max-age=604800, immutable" } },
  )
}
