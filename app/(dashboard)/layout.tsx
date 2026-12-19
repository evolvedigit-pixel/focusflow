import { Sidebar } from "@/components/sidebar"
import { XpFeedback } from "@/components/xp-feedback"
import { AppSky } from "@/components/app-sky"
import { AccessGate } from "@/components/access-gate"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative isolate min-h-screen">
      <AppSky />
      <Sidebar />
      <main id="app-contenu" tabIndex={-1} className="overflow-x-clip outline-none pb-24 pt-14 lg:pb-0 lg:pl-64 lg:pt-0">
        <div className="mx-auto min-h-screen max-w-6xl p-4 sm:p-6 lg:p-10">
          <AccessGate>{children}</AccessGate>
        </div>
      </main>
      <XpFeedback />
    </div>
  )
}
