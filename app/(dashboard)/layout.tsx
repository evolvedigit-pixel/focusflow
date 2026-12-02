import { Sidebar } from "@/components/sidebar"
import { XpFeedback } from "@/components/xp-feedback"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="pt-14 lg:pl-64 lg:pt-0">
        <div className="min-h-screen p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
      <XpFeedback />
    </div>
  )
}
