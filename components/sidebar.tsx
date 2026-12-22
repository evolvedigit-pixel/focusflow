"use client"

import { loadPrefs } from "@/lib/prefs"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { Route,
  Sun, Timer, Trophy, User, MoreHorizontal,
  X, CalendarDays, BookOpen, LogOut, CheckSquare, Activity, Settings, BarChart2, Star, Flame, Users,
  Flower2, ChevronDown, Library, CalendarCheck, Mic,
} from "lucide-react"
import { Logo, LogoMark } from "@/components/logo"
import { ThemeToggle } from "@/components/theme-toggle"
import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence, animate, useDragControls, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "framer-motion"
import { createClient } from "@/lib/supabase/client"
import type { Profile } from "@/lib/db"

// « Organiser » est repliable : ce sont des outils d'appoint, pas le cœur de StudySeal.
const navGroups = [
  { title:"Réviser", items:[
    { href:"/dashboard",   icon:Sun,             label:"Aujourd'hui"       },
    { href:"/programme",   icon:Route,           label:"Mon programme"     },
    { href:"/fiches",      icon:Library,         label:"Fiches"            },
    { href:"/controle",    icon:CalendarCheck,   label:"Contrôles"         },
    { href:"/oral",        icon:Mic,             label:"Oraux"             },
    { href:"/focus",       icon:Timer,           label:"Focus"             },
    { href:"/journal",     icon:BookOpen,        label:"Carnet du soir"    },
    { href:"/salle",       icon:Users,           label:"Salle d'étude"     },
  ]},
  { title:"Progresser", items:[
    { href:"/analytics",   icon:BarChart2,       label:"Ma progression"    },
    { href:"/leaderboard", icon:Trophy,          label:"Tableau d'honneur" },
    { href:"/jardin",      icon:Flower2,         label:"Mon jardin"        },
  ]},
  { title:"Organiser", collapsible: true, items:[
    { href:"/tasks",       icon:CheckSquare,     label:"Devoirs et tâches" },
    { href:"/planner",     icon:CalendarDays,    label:"Planning"          },
    { href:"/habits",      icon:Activity,        label:"Habitudes"         },
    { href:"/goals",       icon:Star,            label:"Objectifs"         },
  ]},
]

// Tout le reste, dans la feuille « Plus » ; les outils d'organisation à part, en bas
const moreSections = [
  { title: null, items: [
    { href:"/fiches",      icon:Library,      label:"Fiches"            },
    { href:"/controle",    icon:CalendarCheck,label:"Contrôles"         },
    { href:"/oral",        icon:Mic,          label:"Oraux"             },
    { href:"/journal",     icon:BookOpen,     label:"Carnet du soir"    },
    { href:"/salle",       icon:Users,        label:"Salle d'étude"     },
    { href:"/analytics",   icon:BarChart2,    label:"Ma progression"    },
    { href:"/leaderboard", icon:Trophy,       label:"Tableau d'honneur" },
    { href:"/profile",     icon:User,         label:"Profil"            },
    { href:"/settings",    icon:Settings,     label:"Paramètres"        },
  ]},
  { title: "Organiser", items: [
    { href:"/tasks",       icon:CheckSquare,  label:"Devoirs et tâches" },
    { href:"/planner",     icon:CalendarDays, label:"Planning"          },
    { href:"/habits",      icon:Activity,     label:"Habitudes"         },
    { href:"/goals",       icon:Star,         label:"Objectifs"         },
  ]},
]
const ORG_KEY = "ss-nav-organiser"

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
    <div className="flex items-center justify-center rounded-full flex-shrink-0 font-bold text-[#fff]"
      style={{ width:size, height:size, fontSize:size*0.3,
        background:"linear-gradient(135deg,#ff6a2e,#e0380d 55%,#b8260a)" }}>
      {initials}
    </div>
  )
}

/**
 * La feuille « Plus » sur téléphone. Elle suit le doigt quand on la tire par sa poignée,
 * et se ferme si on la descend assez loin ou d'un geste rapide ; sinon elle revient en place.
 * Le voile derrière pâlit au même rythme que la feuille descend.
 */
function MoreSheet({ pathname, onClose, onNavigate, onSignOut }: { pathname: string; onClose: () => void; onNavigate: () => void; onSignOut: () => void }) {
  const reduce = useReducedMotion()
  const controls = useDragControls()
  const y = useMotionValue(0)
  const veil = useTransform(y, [0, 360], [1, 0])
  const sheet = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    sheet.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close.current() }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.y > 120 || info.velocity.y > 500) onClose()
    else animate(y, 0, { type: "spring", bounce: reduce ? 0 : 0.2, duration: 0.35, velocity: info.velocity.y })
  }

  const slide = reduce ? { duration: 0.15 } : { type: "spring" as const, bounce: 0, duration: 0.38 }
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
        className="fixed inset-0 z-40 lg:hidden">
        <motion.div style={{ opacity: veil }} onClick={onClose} className="absolute inset-0 bg-[rgba(0,0,0,.5)] backdrop-blur-sm" />
      </motion.div>
      <motion.div initial={reduce ? { opacity: 0 } : { y: "100%" }} animate={reduce ? { opacity: 1 } : { y: 0 }} exit={reduce ? { opacity: 0 } : { y: "100%" }} transition={slide}
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden">
        <motion.div ref={sheet} role="dialog" aria-modal="true" aria-label="Plus de pages" tabIndex={-1}
          drag="y" dragControls={controls} dragListener={false} dragConstraints={{ top: 0 }} dragElastic={{ top: 0.08, bottom: 0 }} dragMomentum={false}
          onDragEnd={onDragEnd} style={{ y }}
          className="ss-dark max-h-[80vh] overflow-y-auto rounded-t-[1.75rem] bg-[#0f0f10] px-4 pb-[calc(92px+env(safe-area-inset-bottom))] outline-none">
          {/* Poignée : toute la bande du haut se saisit */}
          <div onPointerDown={e => controls.start(e)} className="-mx-4 flex h-9 cursor-grab touch-none items-center justify-center active:cursor-grabbing" aria-hidden>
            <span className="h-1 w-10 rounded-full bg-[rgba(255,255,255,.28)]" />
          </div>
          {moreSections.map((sec, si) => (
            <div key={sec.title ?? "main"} className={si ? "mt-4" : ""}>
              {sec.title && <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[rgba(255,255,255,.58)]">{sec.title}</p>}
              <div className="grid grid-cols-3 gap-2">
                {sec.items.map(item => {
                  const active = isActivePath(pathname, item.href)
                  return (
                    <Link key={item.href} href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                      className={cn("ss-press flex h-full flex-col items-center gap-1.5 rounded-2xl border px-2 py-3.5 text-center text-[13px] font-semibold",
                        active ? "border-transparent bg-[linear-gradient(135deg,#ff6a2e,#e0380d_55%,#b8260a)] text-[#fff]" : "border-[rgba(255,255,255,.08)] bg-[#18181b] text-[#fff]")}>
                      <item.icon className={cn("h-5 w-5", active ? "text-[#fff]" : "text-[#ff6a3d]")}/>
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
          <div className="mt-4 border-t border-line pt-4"><ThemeToggle compact /></div>
          <button onClick={onSignOut} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-ink-2 hover:text-ink">
            <LogOut className="h-4 w-4"/> Se déconnecter
          </button>
        </motion.div>
      </motion.div>
    </>
  )
}

export function Sidebar() {
  const pathname   = usePathname()
  const router     = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profile, setProfile]       = useState<Profile|null>(null)
  const [avatarUrl, setAvatarUrl]   = useState<string|null>(null)

  useEffect(() => { setMobileOpen(false) }, [pathname])

  // Fermer la feuille rend la main au bouton « Plus »
  const moreBtn = useRef<HTMLButtonElement>(null)
  function closeSheet() { setMobileOpen(false); moreBtn.current?.focus() }

  // Bloc « Organiser » : fermé par défaut, ouvert si on est sur l'une de ses pages, mémorisé sinon
  const inOrganiser = navGroups.some(g => g.collapsible && g.items.some(i => isActivePath(pathname, i.href)))
  const [orgOpen, setOrgOpen] = useState(false)
  useEffect(() => { try { if (localStorage.getItem(ORG_KEY) === "1") setOrgOpen(true) } catch {} }, [])
  useEffect(() => { if (inOrganiser) setOrgOpen(true) }, [inOrganiser])
  function toggleOrg() {
    setOrgOpen(o => { try { localStorage.setItem(ORG_KEY, o ? "0" : "1") } catch {}; return !o })
  }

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

  const xpPct = profile && profile.xp_to_next_level > 0 ? Math.min(100, Math.round((displayXP / profile.xp_to_next_level) * 100)) : 0

  return (
    <>
      <a href="#app-contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:font-bold">Aller au contenu</a>

      {/* ── MOBILE : barre du haut ── */}
      <div className="ss-chrome fixed left-0 right-0 top-0 z-50 flex h-14 items-center justify-between border-b border-line bg-[color-mix(in_srgb,var(--paper)_86%,transparent)] px-4 backdrop-blur-xl lg:hidden">
        <Link href="/dashboard" aria-label="Aujourd'hui" className="flex items-center">
          <Logo size={28} textClassName="text-[17px]"/>
        </Link>
        <Link href="/profile" className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface py-1 pl-3 pr-1 shadow-[var(--shadow)]">
          {streak > 0 && <span className="flex items-center gap-1 text-xs font-bold text-seal"><Flame className="h-3.5 w-3.5"/>{streak}</span>}
          <span className="text-xs font-bold text-ink">Niv. {displayLevel}</span>
          <Avatar src={avatarUrl} initials={initials} size={28}/>
        </Link>
      </div>

      {/* ── MOBILE : onglets du bas, une pilule d'encre qui flotte ── */}
      <nav aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(.6rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="ss-dark ss-chrome-ink mx-auto grid max-w-lg grid-cols-5 rounded-[1.6rem] border border-[rgba(255,255,255,.08)] bg-[rgba(15,15,16,.94)] p-1.5 shadow-[0_20px_50px_-18px_rgba(0,0,0,.75)] backdrop-blur-xl">
          {tabs.map(t => {
            const active = isActivePath(pathname, t.href)
            return (
              <Link key={t.href} href={t.href} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined}
                className={cn("ss-press relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[1.15rem] text-[11px] font-semibold", active ? "text-[#fff]" : "text-[rgba(255,255,255,.62)]")}>
                {active && <span aria-hidden className="absolute inset-0 -z-0 rounded-[1.15rem] bg-[linear-gradient(135deg,#ff6a2e,#e0380d_55%,#b8260a)] shadow-[0_8px_20px_-8px_rgba(212,47,11,.9)]"/>}
                <t.icon className="relative h-[21px] w-[21px]" strokeWidth={active ? 2.4 : 2}/>
                <span className="relative">{t.label}</span>
              </Link>
            )
          })}
          <button ref={moreBtn} onClick={() => setMobileOpen(o => !o)} aria-expanded={mobileOpen} aria-haspopup="dialog" aria-label={mobileOpen ? "Fermer le menu" : "Plus de pages"}
            className={cn("ss-press flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[1.15rem] text-[11px] font-semibold", mobileOpen ? "bg-[rgba(255,255,255,.1)] text-[#fff]" : "text-[rgba(255,255,255,.62)]")}>
            {mobileOpen ? <X className="h-[21px] w-[21px]"/> : <MoreHorizontal className="h-[21px] w-[21px]"/>}
            Plus
          </button>
        </div>
      </nav>

      {/* ── MOBILE : feuille « Plus », qu'on ferme en la tirant vers le bas ── */}
      <AnimatePresence>
        {mobileOpen && <MoreSheet pathname={pathname} onClose={closeSheet} onNavigate={() => setMobileOpen(false)} onSignOut={handleSignOut} />}
      </AnimatePresence>

      {/* ── BARRE LATÉRALE (ordinateur) : une colonne d'encre ── */}
      <aside className="ss-dark fixed left-0 top-0 z-40 hidden h-screen w-64 flex-col overflow-hidden bg-[#0f0f10] lg:flex">
        <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 -z-10 h-64 w-64 rounded-full bg-[#d42f0b]/30 blur-3xl"/>
        <Link href="/dashboard" aria-label="Aujourd'hui" className="relative flex items-center gap-2.5 px-5 pb-6 pt-6">
          <LogoMark size={34}/>
          <span className="font-display text-[19px] font-bold tracking-[-0.03em] text-[#fff]">StudySeal</span>
        </Link>

        <nav aria-label="Navigation principale" className="relative flex-1 overflow-y-auto px-3 pb-4">
          {navGroups.map(group => {
            const open = !group.collapsible || orgOpen
            const listId = `nav-${group.title.toLowerCase()}`
            return (
            <div key={group.title} className="mb-5">
              {group.collapsible ? (
                <button type="button" onClick={toggleOrg} aria-expanded={open} aria-controls={listId}
                  className="flex min-h-9 w-full items-center gap-2 rounded-lg px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[rgba(255,255,255,.58)] transition-colors hover:text-[#fff]">
                  {group.title}
                  {!open && <span className="rounded-full bg-[rgba(255,255,255,.1)] px-1.5 py-0.5 text-[10px] tracking-normal text-[rgba(255,255,255,.75)]">{group.items.length}</span>}
                  <ChevronDown aria-hidden className={cn("ml-auto h-4 w-4 transition-transform", open && "rotate-180")}/>
                </button>
              ) : (
                <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[rgba(255,255,255,.58)]">{group.title}</p>
              )}
              {open && (
              <div id={listId} className="space-y-0.5">
                {group.items.map(item => {
                  const isActive = isActivePath(pathname, item.href)
                  return (
                    <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined}
                      className={cn("group relative flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-[14.5px] font-medium transition-colors",
                        isActive ? "text-[#fff]" : "text-[rgba(255,255,255,.68)] hover:bg-[rgba(255,255,255,.05)] hover:text-[#fff]")}>
                      {isActive && <span aria-hidden
                        className="absolute inset-0 rounded-xl bg-[linear-gradient(135deg,#ff6a2e_0%,#e0380d_55%,#b8260a_100%)] shadow-[0_10px_24px_-12px_rgba(212,47,11,.95),inset_0_1px_0_rgba(255,255,255,.2)]"/>}
                      <item.icon className={cn("relative h-[18px] w-[18px] transition-transform group-hover:scale-110", !isActive && "text-[rgba(255,255,255,.5)] group-hover:text-[#ff6a3d]")}/>
                      <span className="relative">{item.label}</span>
                    </Link>
                  )
                })}
              </div>
              )}
            </div>
            )
          })}
        </nav>

        <div className="relative border-t border-[rgba(255,255,255,.08)] p-3">
          <div className="mb-2"><ThemeToggle compact /></div>
          <Link href="/profile" aria-current={isActivePath(pathname, "/profile") ? "page" : undefined}
            className={cn("block rounded-2xl border border-[rgba(255,255,255,.08)] bg-[#18181b] p-3 transition-colors hover:border-[rgba(255,255,255,.18)]", isActivePath(pathname, "/profile") && "border-[rgba(255,106,61,.5)]")}>
            <div className="flex items-center gap-3">
              <div className="relative flex-shrink-0">
                <Avatar src={avatarUrl} initials={initials} size={38}/>
                <div className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ffd400] px-1 text-[11px] font-bold text-[#121110]">
                  {displayLevel}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-[#fff]">{displayName}</p>
                <p className="text-xs font-medium text-[rgba(255,255,255,.62)]">{displayXP.toLocaleString("fr-FR")} XP{streak > 0 ? <> · <Flame className="mb-0.5 inline h-3 w-3 text-[#ff6a3d]"/> {streak} j</> : ""}</p>
              </div>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[rgba(255,255,255,.08)]" aria-hidden>
              <motion.div className="h-full origin-left rounded-full bg-[linear-gradient(90deg,#ffd400,#ff8a2a,#e0380d)]" initial={{ scaleX: 0 }} animate={{ scaleX: xpPct / 100 }} transition={{ type: "spring", bounce: 0, duration: 0.6 }}/>
            </div>
          </Link>
          <div className="mt-1 flex gap-1">
            <Link href="/settings" aria-current={isActivePath(pathname, "/settings") ? "page" : undefined}
              className={cn("flex min-h-10 flex-1 items-center gap-2 rounded-xl px-3 text-sm font-medium transition-colors hover:bg-[rgba(255,255,255,.05)] hover:text-[#fff]", isActivePath(pathname, "/settings") ? "text-[#fff]" : "text-[rgba(255,255,255,.62)]")}>
              <Settings className="h-4 w-4"/> Paramètres
            </Link>
            <button onClick={handleSignOut} aria-label="Se déconnecter"
              className="flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-[rgba(255,255,255,.62)] transition-colors hover:bg-[rgba(255,255,255,.05)] hover:text-[#fff]">
              <LogOut className="h-4 w-4"/>
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
