/**
 * Grimsby Sales Coach — Next.js middleware
 *
 * Runs on every request (per the matcher below). Three jobs:
 *
 * 0. Basic Auth site lock (pilot privacy). When BASIC_AUTH_USER and
 *    BASIC_AUTH_PASS are set in the environment, every request must carry
 *    matching Basic Auth credentials or it is rejected with 401. Remove both
 *    env vars to make the site public again. This runs first, before anything
 *    else, so the whole site is private during the pilot.
 *
 * 1. Refresh the Supabase session cookies so they don't expire while a user
 *    is active. Without this, the auth session would silently lapse mid-flow.
 *
 * 2. (Soft) gate authenticated routes. Currently we DO NOT redirect — every
 *    page is accessible without sign-in for the pilot. When we're ready to
 *    enforce sign-in for /home, the redirect block at the bottom is a one-line
 *    flip.
 *
 * The matcher excludes static assets and image optimisation routes so the
 * middleware never runs on _next/static, images, favicons or font files.
 */

import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

function isAuthorised(request: NextRequest): boolean {
  const user = process.env.BASIC_AUTH_USER
  const pass = process.env.BASIC_AUTH_PASS

  // If credentials aren't configured, the lock is off (site public).
  if (!user || !pass) return true

  const header = request.headers.get('authorization')
  if (!header || !header.startsWith('Basic ')) return false

  const decoded = Buffer.from(
    header.slice('Basic '.length),
    'base64',
  ).toString('utf-8')
  const [inputUser, inputPass] = decoded.split(':')

  return inputUser === user && inputPass === pass
}

// App routes that require sign-in. Marketing/legal pages, the public example
// page, the sign-up (/pilot) and /sign-in routes, and /api are intentionally
// NOT listed, so they stay open. /api routes self-gate (they return 401).
const PROTECTED_PREFIXES = [
  '/home',
  '/coach',
  '/objection',
  '/complaint',
  '/follow-up',
  '/habit',
  '/sales-process',
  '/practice',
  '/check-wording',
  '/history',
  '/saved',
  '/scripts',
  '/process',
  '/products',
  '/training',
  '/help',
  '/notifications',
  '/profile',
  '/manager',
  '/team-access',
  '/manager-help',
  '/onboard',
]

export async function middleware(request: NextRequest) {
  // Site lock — reject unauthenticated requests before doing anything else.
  if (!isAuthorised(request)) {
    return new NextResponse('Grimsby Sales Coach — restricted access', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="Grimsby Sales Coach"',
      },
    })
  }

  // Start with a passthrough response. We mutate its cookies below.
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: do not insert ANY logic between createServerClient and
  // getUser(). Doing so can desync the session.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Access control. The Dealer Principal switches staff on and off on the
  // Team access page (table public.staff_access). Owner emails in the
  // ALLOWED_EMAILS env var always get in, so the Dealer Principal can never
  // lock himself out. Anyone else signed in but not switched on is signed out
  // and refused. Fails closed if the check errors.
  if (user) {
    const owners = (process.env.ALLOWED_EMAILS ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
    const email = (user.email ?? '').toLowerCase()
    let permitted = owners.includes(email)
    if (!permitted) {
      const { data, error } = await supabase.rpc('has_staff_access')
      permitted = !error && data === true
    }
    if (!permitted) {
      await supabase.auth.signOut()
      if (request.nextUrl.pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'This account is not switched on for the Grimsby Sales Coach.' }, { status: 403 })
      }
      const url = request.nextUrl.clone()
      url.pathname = '/sign-in'
      url.search = '?error=not_allowed'
      const redirect = NextResponse.redirect(url)
      supabaseResponse.cookies.getAll().forEach((c) => redirect.cookies.set(c))
      return redirect
    }
  }

  // Login gate — app routes require sign-in. Marketing/legal pages, the public
  // example page, the sign-up/sign-in routes and API routes stay open.
  if (!user) {
    const { pathname } = request.nextUrl
    const isProtected = PROTECTED_PREFIXES.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`)
    )
    if (isProtected) {
      const url = request.nextUrl.clone()
      url.pathname = '/sign-in'
      url.searchParams.set('next', pathname)
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static assets)
     * - _next/image (image optimisation)
     * - favicon.ico
     * - image file extensions (svg, png, jpg, jpeg, gif, webp)
     * - api/cron (self-gated via CRON_SECRET; must not run session/cookie
     *   middleware, which 400s on oversized forwarded cookies)
     */
    '/((?!api/cron|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
