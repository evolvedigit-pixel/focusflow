"use client"

import { loadPrefs } from "@/lib/prefs"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  Sun, Timer, Trophy, User, Layers, MoreHorizontal,
  X, CalendarDays, BookOpen, LogOut, CheckSquare, Activity, Settings, BarChart2, Star, Flame, Users,
  Flower2,
} from "lucide-react"
import { countDueCards } from "@/lib/flashcards"
import { XP_EVENT } from "@/lib/xp"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import type { Profile } from "@/lib/db"

const navGroups = [
  { title:"Travailler", items:[
    { href:"/dashboard",   icon:Sun,             label:"Aujourd'hui"     },
    { href:"/focus",       icon:Timer,           label:"Focus"           },
    { href:"/reviser",     icon:Layers,          label:"Réviser"         },
    { href:"/salle",       icon:Users,           label:"Salle d'étude"   },
    { href:"/tasks",       icon:CheckSquare,     label:"Tâches"          },
  ]},
  { title:"Organiser", items:[
    { href:"/planner",     icon:CalendarDays,    label:"Planning"        },
    { href:"/habits",      icon:Activity,        label:"Habitudes"       },
    { href:"/goals",       icon:Star,            label:"Objectifs"       },
  ]},
  { title:"Progresser", items:[
    { href:"/jardin",      icon:Flower2,         label:"Mon jardin"      },
    { href:"/analytics",   icon:BarChart2,       label:"Analyse"         },
    { href:"/leaderboard", icon:Trophy,          label:"Classement"      },
    { href:"/journal",     icon:BookOpen,        label:"Journal"         },
  ]},
]

// Tout le reste, dans la feuille « Plus »
const moreItems = [
  { href:"/salle",       icon:Users,       label:"Salle d'étude" },
  { href:"/tasks",       icon:CheckSquare, label:"Tâches"      },
  { href:"/habits",      icon:Activity,    label:"Habitudes"   },
  { href:"/goals",       icon:Star,        label:"Objectifs"   },
  { href:"/jardin",      icon:Flower2,     label:"Mon jardin"  },
  { href:"/analytics",   icon:BarChart2,   label:"Analyse"     },
  { href:"/leaderboard", icon:Trophy,      label:"Classement"  },
  { href:"/journal",     icon:BookOpen,    label:"Journal"     },
  { href:"/profile",     icon:User,        label:"Profil"      },
  { href:"/settings",    icon:Settings,    label:"Paramètres"  },
]

// Barre du bas sur téléphone : les 4 écrans du quotidien + « Plus »
const tabs = [
  { href:"/dashboard", icon:Sun,          label:"Aujourd'hui" },
  { href:"/focus",     icon:Timer,        label:"Focus"       },
  { href:"/reviser",   icon:Layers,       label:"Réviser"     },
  { href:"/planner",   icon:CalendarDays, label:"Planning"    },
]

function isActivePath(pathname: string, href: string) {
  if (href === "/tasks" && pathname.startsWith("/daily")) return true
  return pathname === href || pathname.startsWith(href + "/")
}

function Avatar({ src, initials, size=40 }: { src:string|null; initials:string; size?:number }) {
  const [broken, setBroken] = useState(false)
  if (src && !broken) {
    return (
      <img src={src} alt="" onError={() => setBroken(true)}
        className="rounded-full object-cover flex-shrink-0"
        style={{ width:size, height:size }}/>
    )
  }
  return (
    <div className="flex items-center justify-center rounded-full flex-shrink-0 font-bold text-on-brand"
      style={{ width:size, height:size, fontSize:size*0.3,
        background:"var(--brand)" }}>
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
  const [dueCount, setDueCount]     = useState(0)

  useEffect(() => { setMobileOpen(false) }, [pathname])
  useEffect(() => {
    const refresh = () => { countDueCards().then(setDueCount).catch(() => {}) }
    refresh()
    window.addEventListener(XP_EVENT, refresh)
    return () => window.removeEventListener(XP_EVENT, refresh)
  }, [pathname])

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
    loadPrefs().catch(() => {})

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
  const yesterday    = new Date(Date.now() - 86400000)
  const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`
  const last         = (profile as { last_session_date?: string|null } | null)?.last_session_date
  const streak       = last && (last === ymd(new Date()) || last === ymd(yesterday)) ? (profile?.streak ?? 0) : 0

  return (
    <>
      {/* ── MOBILE : barre du haut ── */}
      <div className="fixed left-0 right-0 top-0 z-50 flex items-center justify-between border-b border-line bg-background/80 px-4 py-2.5 backdrop-blur-xl lg:hidden">
        <Link href="/dashboard" className="flex items-center">
          <Logo size={28} textClassName="text-base"/>
        </Link>
        <Link href="/profile" className="flex items-center gap-2 rounded-full border border-line bg-panel py-1 pl-3 pr-1">
          {streak > 0 && <span className="flex items-center gap-1 text-xs font-bold text-gold"><Flame className="h-3.5 w-3.5"/>{streak}</span>}
          <span className="text-xs font-semibold text-white/80">Niv. {displayLevel}</span>
          <Avatar src={avatarUrl} initials={initials} size={26}/>
        </Link>
      </div>

      {/* ── MOBILE : onglets du bas ── */}
      <nav aria-label="Navigation principale"
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-line bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {tabs.map(t => {
            const active = isActivePath(pathname, t.href)
            return (
              <Link key={t.href} href={t.href} onClick={() => setMobileOpen(false)}
                className={cn("relative flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium", active ? "text-brand" : "text-white/60")}>
                <span className="relative">
                  <t.icon className="h-[22px] w-[22px]"/>
                  {t.href === "/reviser" && dueCount > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 min-w-[18px] rounded-full bg-brand px-1 text-center text-[11px] font-bold leading-[18px] text-on-brand">{dueCount > 99 ? "99+" : dueCount}</span>
                  )}
                </span>
                {t.label}
              </Link>
            )
          })}
          <button onClick={() => setMobileOpen(o => !o)} aria-expanded={mobileOpen}
            className={cn("flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium", mobileOpen ? "text-brand" : "text-white/60")}>
            {mobileOpen ? <X className="h-[22px] w-[22px]"/> : <MoreHorizontal className="h-[22px] w-[22px]"/>}
            Plus
          </button>
        </div>
      </nav>

      {/* ── MOBILE : feuille « Plus » ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }} onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"/>
            <motion.div initial={{ y:"100%" }} animate={{ y:0 }} exit={{ y:"100%" }} transition={{ type:"spring", stiffness:380, damping:36 }}
              className="fixed bottom-[calc(60px+env(safe-area-inset-bottom))] left-0 right-0 z-40 max-h-[75vh] overflow-y-auto rounded-t-3xl border-t border-line bg-background p-4 lg:hidden">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20"/>
              <div className="grid grid-cols-3 gap-2">
                {moreItems.map(item => {
                  const active = isActivePath(pathname, item.href)
                  return (
                    <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
                      className={cn("flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3.5 text-sm font-medium",
                        active ? "border-[color-mix(in_srgb,var(--brand)_40%,transparent)] bg-[color-mix(in_srgb,var(--brand)_12%,transparent)] text-white" : "border-line bg-panel text-white/80")}>
                      <item.icon className={cn("h-5 w-5", active ? "text-brand" : "text-white/70")}/>
                      {item.label}
                    </Link>
                  )
                })}
              </div>
              <div className="mt-3 border-t border-line pt-3"><ThemeToggle compact /></div>
              <button onClick={handleSignOut} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm text-white/60 hover:text-white">
                <LogOut className="h-4 w-4"/> Se déconnecter
              </button>
            </motion.div>
          </>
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
              <p className="px-4 pb-1.5 text-xs font-semibold uppercase tracking-wider text-white/65">{group.title}</p>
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
              <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-xs font-bold text-on-brand"
                style={{ border:"1.5px solid var(--background)" }}>
                {displayLevel}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{displayName}</p>
              <p className="text-xs text-amber-300/80">{displayXP.toLocaleString("fr-FR")} XP · niveau {displayLevel}</p>
            </div>
            <User className="h-4 w-4 text-white/55"/>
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
