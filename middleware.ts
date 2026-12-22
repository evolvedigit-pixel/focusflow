import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
 
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
 
  // Routes publiques — toujours accessibles
  const publicPaths = ['/', '/login', '/signup']
  const isPublic = publicPaths.includes(pathname) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.match(/\.(svg|png|jpg|jpeg|gif|webp|ico|css|js)$/)
 
  let supabaseResponse = NextResponse.next({ request })
 
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )
 
  const { data: { user } } = await supabase.auth.getUser()
 
  // Pas connecté + essaie d'accéder à une page protégée → landing
  const protectedPaths = [
    '/dashboard', '/programme', '/payer', '/planner', '/habits', '/tasks',
    '/focus', '/journal', '/leaderboard', '/profile', '/share',
    '/analytics', '/daily', '/goals', '/settings', '/bienvenue', '/reviser', '/salle', '/jardin',
    '/fiches', '/interro', '/controle', '/oral',
  ]
  const isProtected = protectedPaths.some(p => pathname.startsWith(p))

  // Les anciennes fiches de révision ont laissé place au jardin
  if (pathname === '/reviser' || pathname.startsWith('/reviser/')) {
    return NextResponse.redirect(new URL(user ? '/jardin' : '/', request.url))
  }
 
  // Lien d'invitation d'une salle : page d'accueil publique si pas connecté
  const salle = pathname.match(/^\/salle\/([A-Za-z0-9]{4,12})\/?$/)
  if (salle && !user) {
    return NextResponse.redirect(new URL(`/rejoindre/${salle[1].toUpperCase()}`, request.url))
  }
  const rejoindre = pathname.match(/^\/rejoindre\/([A-Za-z0-9]{4,12})\/?$/)
  if (rejoindre && user) {
    return NextResponse.redirect(new URL(`/salle/${rejoindre[1].toUpperCase()}`, request.url))
  }

  if (isProtected && !user) {
    return NextResponse.redirect(new URL('/', request.url))
  }
 
  // Connecté + sur landing/login/signup → dashboard
  if (user && (pathname === '/' || pathname === '/login' || pathname === '/signup')) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }
 
  return supabaseResponse
}
 
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp3)$).*)',
  ],
}
 