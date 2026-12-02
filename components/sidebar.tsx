"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard, Timer, Trophy, User,
  Menu, X, CalendarDays, BookOpen, LogOut, CheckSquare, Activity, Settings, BarChart2, Star,
} from "lucide-react"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import type { Profile } from "@/lib/db"

const navGroups = [
  { title:"Aujourd'hui", items:[
    { href:"/dashboard",   icon:LayoutDashboard, label:"Tableau de bord" },
    { href:"/focus",       icon:Timer,           label:"Focus"           },
    { href:"/tasks",       icon:CheckSquare,     label:"Tâches"          },
  ]},
  { title:"Organiser", items:[
    { href:"/planner",     icon:CalendarDays,    label:"Planning"        },
    { href:"/habits",      icon:Activity,        label:"Habitudes"       },
    { href:"/goals",       icon:Star,            label:"Objectifs"       },
  ]},
  { title:"Progresser", items:[
    { href:"/analytics",   icon:BarChart2,       label:"Analyse"         },
    { href:"/leaderboard", icon:Trophy,          label:"Classement"      },
    { href:"/journal",     icon:BookOpen,        label:"Journal"         },
  ]},
]

function isActivePath(pathname: string, href: string) {
  if (href === "/tasks" && pathname.startsWith("/daily")) return true
  return pathname === href || pathname.startsWith(href + "/")
}

function Avatar({ src, initials, size=40 }: { src:string|null; initials:string; size?:number }) {
  if (src) {
    return (
      <img src={src} alt="avatar"
        className="rounded-full object-cover flex-shrink-0"
        style={{ width:size, height:size }}/>
    )
  }
  return (
    <div className="flex items-center justify-center rounded-full flex-shrink-0 font-bold text-white"
      style={{ width:size, height:size, fontSize:size*0.3,
        background:"linear-gradient(135deg,#7c3aed,#6366f1)" }}>
      {initials}
    </div>
  )
}

export function Sidebar() {
  const pathname   = usePathname()
  const router     = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profile, setProfile]       = useState<Profile|null>(null)
  const [avatarUrl, setAvatarUrl]   = useState<string|null>(null)

  useEffect(() => {
    const supabase = createClient()

    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from("profiles")
        .select("*, display_name, avatar_url").eq("id", user.id).single()
      setProfile(data)
      setAvatarUrl(data?.avatar_url ?? null)
    }

    loadProfile()

    // Rafraîchir quand une session focus est terminée
    const handler = () => loadProfile()
    window.addEventListener("focusSessionCompleted", handler)

    // Rafraîchir toutes les 30s si on est sur la page focus
    const interval = setInterval(loadProfile, 30000)

    return () => {
      window.removeEventListener("focusSessionCompleted", handler)
      clearInterval(interval)
    }
  }, [])

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/login"); router.refresh()
  }

  const displayName  = profile?.display_name ?? profile?.name ?? profile?.full_name ?? "Utilisateur"
  const displayXP    = profile?.xp ?? 0
  const displayLevel = profile?.level ?? 1
  const initials     = displayName.slice(0,2).toUpperCase()

  return (
    <>
      {/* ── MOBILE TOP BAR ── */}
      <div className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3 border-b border-white/[0.08] bg-background/80 backdrop-blur-xl lg:hidden">
        <Link href="/dashboard" className="flex items-center">
          <Logo size={30} textClassName="text-base"/>
        </Link>
        <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2 rounded-lg hover:bg-white/[0.05]">
          {mobileOpen ? <X className="h-5 w-5"/> : <Menu className="h-5 w-5"/>}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-10 }}
            className="fixed top-14 left-0 right-0 z-40 border-b border-white/[0.08] bg-background/95 backdrop-blur-xl lg:hidden">
            <nav className="flex max-h-[calc(100vh-3.5rem)] flex-col gap-1 overflow-y-auto p-4">
              {navGroups.map(group => (
                <div key={group.title} className="mb-2">
                  <p className="px-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-white/40">{group.title}</p>
                  {group.items.map(item => {
                    const isActive = isActivePath(pathname, item.href)
                    return (
                      <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
                        className={cn("flex items-center gap-3 rounded-xl px-4 py-2.5 transition-all duration-200",
                          isActive ? "bg-[color-mix(in_srgb,var(--brand)_14%,transparent)] text-white" : "text-white/60 hover:bg-white/[0.04] hover:text-white")}>
                        <item.icon className={cn("h-5 w-5", isActive && "text-brand")}/>
                        <span className="font-medium">{item.label}</span>
                      </Link>
                    )
                  })}
                </div>
              ))}
              <div className="mt-1 border-t border-line pt-3"><ThemeToggle compact /></div>
              <div className="mt-1 flex items-center gap-2 pt-1">
                <Link href="/profile" onClick={() => setMobileOpen(false)} className="flex flex-1 items-center gap-3 rounded-xl px-3 py-2 hover:bg-white/[0.04]">
                  <Avatar src={avatarUrl} initials={initials} size={32}/>
                  <span className="truncate text-sm font-medium">{displayName}</span>
                </Link>
                <Link href="/settings" onClick={() => setMobileOpen(false)} aria-label="Paramètres" className="rounded-xl p-2.5 text-white/60 hover:bg-white/[0.04] hover:text-white"><Settings className="h-5 w-5"/></Link>
                <button onClick={handleSignOut} aria-label="Se déconnecter" className="rounded-xl p-2.5 text-white/60 hover:bg-white/[0.04] hover:text-white"><LogOut className="h-5 w-5"/></button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── SIDEBAR DESKTOP ── */}
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col border-r border-line bg-sidebar backdrop-blur-xl lg:flex">
        <Link href="/dashboard" className="flex items-center px-6 py-6">
          <Logo size={36} textClassName="text-xl"/>
        </Link>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {navGroups.map(group => (
            <div key={group.title} className="mb-5">
              <p className="px-4 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/40">{group.title}</p>
              <div className="space-y-0.5">
                {group.items.map(item => {
                  const isActive = isActivePath(pathname, item.href)
                  return (
                    <Link key={item.href} href={item.href}
                      className={cn("relative flex items-center gap-3 rounded-xl px-4 py-2.5 transition-colors duration-200",
                        isActive ? "text-white" : "text-white/60 hover:text-white")}>
                      {isActive && (
                        <motion.div layoutId="activeNav"
                          className="absolute inset-0 rounded-xl border border-[color-mix(in_srgb,var(--brand)_30%,transparent)] bg-[color-mix(in_srgb,var(--brand)_14%,transparent)]"
                          transition={{ type:"spring", stiffness:500, damping:30 }}/>
                      )}
                      <item.icon className={cn("relative z-10 h-[18px] w-[18px]", isActive && "text-brand")}/>
                      <span className="relative z-10 text-[15px] font-medium">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <div className="mb-2"><ThemeToggle compact /></div>
          <Link href="/profile"
            className={cn("flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-white/[0.05]", isActivePath(pathname, "/profile") && "bg-white/[0.05]")}>
            <div className="relative flex-shrink-0">
              <Avatar src={avatarUrl} initials={initials} size={40}/>
              <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-on-brand"
                style={{ border:"1.5px solid var(--background)" }}>
                {displayLevel}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{displayName}</p>
              <p className="text-xs text-amber-300/80">{displayXP.toLocaleString("fr-FR")} XP · niveau {displayLevel}</p>
            </div>
            <User className="h-4 w-4 text-white/30"/>
          </Link>
          <div className="mt-1 flex gap-1">
            <Link href="/settings"
              className={cn("flex flex-1 items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-white/[0.04] hover:text-white", isActivePath(pathname, "/settings") ? "text-white" : "text-white/50")}>
              <Settings className="h-4 w-4"/> Paramètres
            </Link>
            <button onClick={handleSignOut}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-white/50 transition-colors hover:bg-white/[0.04] hover:text-white">
              <LogOut className="h-4 w-4"/> Déconnexion
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
