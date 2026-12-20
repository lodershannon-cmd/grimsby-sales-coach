/**
 * Grimsby Sales Coach — sign-out endpoint
 *
 * POST /auth/sign-out
 *
 * Ends the Supabase session and redirects the user back to the marketing
 * landing page. The Header sign-out button posts here.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const { origin } = new URL(request.url)
  const supabase = await createClient()
  await supabase.auth.signOut()
  return NextResponse.redirect(`${origin}/`, { status: 303 })
}
