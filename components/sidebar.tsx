"use client"

import { loadPrefs } from "@/lib/prefs"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Route,
  Sun, Timer, Trophy, User, MoreHorizontal,
  X, CalendarDays, BookOpen, LogOut, CheckSquare, Activity, Settings, BarChart2, Star, Flame, Users,
  Flower2,
} from "lucide-react"
import { Logo } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import type { Profile } from "@/lib/db"

const navGroups = [
  { title:"Réviser", items:[
    { href:"/dashboard",   icon:Sun,             label:"Aujourd'hui"       },
    { href:"/programme",   icon:Route,           label:"Mon programme"     },
    { href:"/focus",       icon:Timer,           label:"Focus"             },
    { href:"/salle",       icon:Users,           label:"Salle d'étude"     },
  ]},
  { title:"Progresser", items:[
    { href:"/analytics",   icon:BarChart2,       label:"Ma progression"    },
    { href:"/leaderboard", icon:Trophy,          label:"Tableau d'honneur" },
    { href:"/jardin",      icon:Flower2,         label:"Mon jardin"        },
    { href:"/journal",     icon:BookOpen,        label:"Carnet du soir"    },
  ]},
  { title:"Organiser", items:[
    { href:"/tasks",       icon:CheckSquare,     label:"Devoirs et tâches" },
    { href:"/planner",     icon:CalendarDays,    label:"Planning"          },
    { href:"/habits",      icon:Activity,        label:"Habitudes"         },
    { href:"/goals",       icon:Star,            label:"Objectifs"         },
  ]},
]

// Tout le reste, dans la feuille « Plus »
const moreItems = [
  { href:"/salle",       icon:Users,        label:"Salle d'étude"     },
  { href:"/analytics",   icon:BarChart2,    label:"Ma progression"    },
  { href:"/leaderboard", icon:Trophy,       label:"Tableau d'honneur" },
  { href:"/journal",     icon:BookOpen,     label:"Carnet du soir"    },
  { href:"/tasks",       icon:CheckSquare,  label:"Devoirs et tâches" },
  { href:"/planner",     icon:CalendarDays, label:"Planning"          },
  { href:"/habits",      icon:Activity,     label:"Habitudes"         },
  { href:"/goals",       icon:Star,         label:"Objectifs"         },
  { href:"/profile",     icon:User,         label:"Profil"            },
  { href:"/settings",    icon:Settings,     label:"Paramètres"        },
]

// Barre du bas sur téléphone : les 4 écrans du quotidien + « Plus »
const tabs = [
  { href:"/dashboard", icon:Sun,          label:"Aujourd'hui" },
  { href:"/programme", icon:Route,        label:"Programme"   },
  { href:"/focus",     icon:Timer,        label:"Focus"       },
  { href:"/jardin",    icon:Flower2,      label:"Jardin"      },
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

  useEffect(() => { setMobileOpen(false) }, [pathname])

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
      <a href="#app-contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:font-bold">Aller au contenu</a>

      {/* ── MOBILE : barre du haut ── */}
      <div className="fixed left-0 right-0 top-0 z-50 flex h-14 items-center justify-between border-b border-line bg-[var(--paper)] px-4 lg:hidden">
        <Link href="/dashboard" aria-label="Aujourd'hui" className="flex items-center">
          <Logo size={26} textClassName="text-base"/>
        </Link>
        <Link href="/profile" className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface py-1 pl-3 pr-1">
          {streak > 0 && <span className="flex items-center gap-1 text-xs font-bold text-gold"><Flame className="h-3.5 w-3.5"/>{streak}</span>}
          <span className="text-xs font-bold text-ink">Niv. {displayLevel}</span>
          <Avatar src={avatarUrl} initials={initials} size={28}/>
        </Link>
      </div>

      {/* ── MOBILE : onglets du bas ── */}
      <nav aria-label="Navigation principale"
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-line bg-[var(--paper)] pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {tabs.map(t => {
            const active = isActivePath(pathname, t.href)
            return (
              <Link key={t.href} href={t.href} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined}
                className={cn("relative flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs font-bold", active ? "text-brand" : "text-ink-2")}>
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-brand"/>}
                <t.icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 2}/>
                {t.label}
              </Link>
            )
          })}
          <button onClick={() => setMobileOpen(o => !o)} aria-expanded={mobileOpen} aria-label={mobileOpen ? "Fermer le menu" : "Plus de pages"}
            className={cn("flex min-h-[60px] flex-col items-center justify-center gap-1 text-xs font-bold", mobileOpen ? "text-brand" : "text-ink-2")}>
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
              className="fixed inset-0 z-40 bg-black/40 lg:hidden"/>
            <motion.div initial={{ y:"100%" }} animate={{ y:0 }} exit={{ y:"100%" }} transition={{ type:"spring", stiffness:380, damping:36 }}
              className="fixed bottom-[calc(60px+env(safe-area-inset-bottom))] left-0 right-0 z-40 max-h-[75vh] overflow-y-auto rounded-t-2xl border-t border-line bg-[var(--paper)] p-4 lg:hidden">
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong"/>
              <div className="grid grid-cols-3 gap-2">
                {moreItems.map(item => {
                  const active = isActivePath(pathname, item.href)
                  return (
                    <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined}
                      className={cn("flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3.5 text-sm font-bold",
                        active ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-ink")}>
                      <item.icon className={cn("h-5 w-5", active ? "text-brand" : "text-ink-2")}/>
                      {item.label}
                    </Link>
                  )
                })}
              </div>
              <div className="mt-4 border-t border-line pt-4"><ThemeToggle compact /></div>
              <button onClick={handleSignOut} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-ink-2 hover:text-ink">
                <LogOut className="h-4 w-4"/> Se déconnecter
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── BARRE LATÉRALE (ordinateur) ── */}
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col border-r border-line bg-sidebar lg:flex">
        <Link href="/dashboard" aria-label="Aujourd'hui" className="flex items-center px-5 py-5">
          <Logo size={30} textClassName="text-lg"/>
        </Link>

        <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-3 pb-4">
          {navGroups.map(group => (
            <div key={group.title} className="mb-5">
              <p className="px-3 pb-1.5 text-xs font-bold uppercase tracking-[0.12em] text-ink-2">{group.title}</p>
              <div className="space-y-0.5">
                {group.items.map(item => {
                  const isActive = isActivePath(pathname, item.href)
                  return (
                    <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined}
                      className={cn("relative flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-[15px] font-semibold transition-colors",
                        isActive ? "bg-surface text-ink shadow-[0_1px_0_var(--line)]" : "text-ink-2 hover:bg-surface/60 hover:text-ink")}>
                      {isActive && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-brand"/>}
                      <item.icon className={cn("h-[18px] w-[18px]", isActive && "text-brand")}/>
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          <div className="mb-2"><ThemeToggle compact /></div>
          <Link href="/profile" aria-current={isActivePath(pathname, "/profile") ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-lg p-2.5 transition-colors hover:bg-surface", isActivePath(pathname, "/profile") && "bg-surface")}>
            <div className="relative flex-shrink-0">
              <Avatar src={avatarUrl} initials={initials} size={38}/>
              <div className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] font-bold text-[var(--paper)]">
                {displayLevel}
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-ink">{displayName}</p>
              <p className="text-xs font-semibold text-gold">{displayXP.toLocaleString("fr-FR")} XP{streak > 0 ? ` · série ${streak} j` : ""}</p>
            </div>
          </Link>
          <div className="mt-1 flex gap-1">
            <Link href="/settings" aria-current={isActivePath(pathname, "/settings") ? "page" : undefined}
              className={cn("flex min-h-10 flex-1 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors hover:bg-surface hover:text-ink", isActivePath(pathname, "/settings") ? "text-ink" : "text-ink-2")}>
              <Settings className="h-4 w-4"/> Paramètres
            </Link>
            <button onClick={handleSignOut} aria-label="Se déconnecter"
              className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-ink-2 transition-colors hover:bg-surface hover:text-ink">
              <LogOut className="h-4 w-4"/>
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
