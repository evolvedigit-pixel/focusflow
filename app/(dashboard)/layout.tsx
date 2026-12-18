import { Sidebar } from "@/components/sidebar"
import { XpFeedback } from "@/components/xp-feedback"
import { AppSky } from "@/components/app-sky"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="relative isolate min-h-screen">
      <AppSky />
      <Sidebar />
      <main id="app-contenu" tabIndex={-1} className="outline-none pb-24 pt-14 lg:pb-0 lg:pl-64 lg:pt-0">
        <div className="mx-auto min-h-screen max-w-6xl p-4 sm:p-6 lg:p-10">
          {children}
        </div>
      </main>
      <XpFeedback />
    </div>
  )
}
