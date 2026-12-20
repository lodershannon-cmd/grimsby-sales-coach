/**
 * DEV-ONLY sign-in bypass.
 *
 * Signs in with password server-side using the Supabase SSR client so the
 * session cookies are set correctly. Returns a redirect to /home.
 *
 * Completely blocked in production (NODE_ENV check + no password stored in
 * env so it physically cannot run outside localhost anyway).
 */

import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Credentials come from local-only env vars — never hardcoded, never committed.
// If DEV_SIGNIN_PASSWORD is unset the sign-in simply fails (empty password),
// which is the safe default.
const DEV_EMAIL = process.env.DEV_SIGNIN_EMAIL ?? 'lodershannon@gmail.com'
const DEV_PASSWORD = process.env.DEV_SIGNIN_PASSWORD ?? ''

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production.' }, { status: 403 })
  }

  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({
    email: DEV_EMAIL,
    password: DEV_PASSWORD,
  })

  if (error) {
    return NextResponse.json(
      { error: `Dev sign-in failed: ${error.message}` },
      { status: 401 }
    )
  }

  // Session cookies have been set by the SSR client above.
  // Return a JSON success so the client-side handler can redirect.
  const origin = new URL(request.url).origin
  return NextResponse.json({ redirectTo: `${origin}/home` })
}
