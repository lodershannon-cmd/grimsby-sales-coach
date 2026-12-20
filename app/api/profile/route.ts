/**
 * Grimsby Sales Coach — /api/profile
 *
 * GET  — return the current user's profile (display_name, role, seat_status,
 *         dealership name). Used by the profile page's client component.
 *
 * PATCH — update display_name only. Role and dealership changes are admin-only
 *          and must go through the Supabase dashboard or a future admin panel.
 *
 * Privacy:
 *   - Only the authenticated user can read or update their own profile.
 *   - display_name is stored in the profiles table, never in auth.users.
 *   - No customer PII flows through this route.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

const DISPLAY_NAME_MAX = 60

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/profile
// ─────────────────────────────────────────────────────────────────────────────
export async function GET() {
  const user = await getSessionUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 })
  }

  const supabase = await createClient()

  // Fetch dealership name if attached
  let dealershipName: string | null = null
  if (user.dealership_id) {
    const { data: dealership } = await supabase
      .from('dealerships')
      .select('name')
      .eq('id', user.dealership_id)
      .single()
    dealershipName = (dealership?.name as string) ?? null
  }

  return NextResponse.json({
    id: user.id,
    email: user.email,
    display_name: user.display_name,
    role: user.role,
    seat_status: user.seat_status,
    dealership_id: user.dealership_id,
    dealership_name: dealershipName,
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/profile
// ─────────────────────────────────────────────────────────────────────────────
export async function PATCH(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400 }
    )
  }

  const { display_name } = (body as { display_name?: unknown }) ?? {}

  if (typeof display_name !== 'string') {
    return NextResponse.json(
      { error: 'display_name must be a string.' },
      { status: 400 }
    )
  }

  const trimmed = display_name.trim()

  if (trimmed.length === 0) {
    return NextResponse.json(
      { error: 'Display name cannot be empty.' },
      { status: 400 }
    )
  }
  if (trimmed.length > DISPLAY_NAME_MAX) {
    return NextResponse.json(
      { error: `Display name must be ${DISPLAY_NAME_MAX} characters or fewer.` },
      { status: 400 }
    )
  }

  const supabase = await createClient()
  const { error: dbError } = await supabase
    .from('profiles')
    .update({ display_name: trimmed })
    .eq('id', user.id)

  if (dbError) {
    console.error('[api/profile] PATCH failed', dbError)
    return NextResponse.json(
      { error: 'Could not save changes. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ ok: true, display_name: trimmed })
}
