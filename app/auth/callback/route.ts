/**
 * Grimsby Sales Coach — Supabase Auth callback handler
 *
 * The email magic link sent by Supabase points here:
 *   https://<site>/auth/callback?code=<one-time-code>&next=<where-to-land>
 *
 * We exchange the one-time code for an actual session, then redirect to the
 * destination (default /home). If anything goes wrong, redirect to /sign-in
 * with an `error` query so the form can surface a helpful message.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const nextRaw = searchParams.get('next') ?? '/onboard'
  // Prevent open-redirect: only allow paths that start with /
  const next = nextRaw.startsWith('/') ? nextRaw : '/onboard'

  if (!code) {
    return NextResponse.redirect(`${origin}/sign-in?error=missing_code`)
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    return NextResponse.redirect(`${origin}/sign-in?error=callback_failed`)
  }

  // Check if this user has already completed onboarding.
  // If yes, send them to /home. If no (or profile missing), send to /onboard.
  // The 'next' param from the magic link takes precedence when explicitly set.
  if (data.user && nextRaw === '/onboard') {
    const { data: profile } = await supabase
      .from('profiles')
      .select('onboarding_complete')
      .eq('id', data.user.id)
      .single()

    const alreadyDone = (profile?.onboarding_complete as boolean) === true
    return NextResponse.redirect(`${origin}${alreadyDone ? '/home' : '/onboard'}`)
  }

  return NextResponse.redirect(`${origin}${next}`)
}
