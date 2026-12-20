/**
 * Grimsby Sales Coach — POST /api/manager/invite
 *
 * Invites a new staff member to the dealership by email.
 * Uses the Supabase admin client to call auth.admin.inviteUserByEmail(),
 * which sends a magic-link email. The new user's profile will be set to
 * the manager's dealership_id via user metadata, which the auth trigger
 * (handle_new_user) reads when creating the profiles row.
 *
 * Access control:
 *   - Caller must be authenticated with role 'manager' or 'admin'.
 *   - Caller must have a non-null dealership_id.
 *
 * Rate limited: max 5 invites per hour per manager (enforced in-memory).
 * This is a simple guard — production should use a DB-backed counter.
 *
 * Privacy:
 *   - The invitee's email is passed to Supabase Auth only — not stored by us.
 *   - The only metadata stored is dealership_id (a UUID), which is not PII.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { createAdminClient } from '@/lib/supabase/admin'

// Simple in-memory invite rate limiter: max 5 per manager per hour
const inviteWindow: Record<string, { count: number; resetAt: number }> = {}

function checkInviteLimit(managerId: string): boolean {
  const now = Date.now()
  const entry = inviteWindow[managerId]
  if (!entry || now > entry.resetAt) {
    inviteWindow[managerId] = { count: 1, resetAt: now + 60 * 60 * 1000 }
    return true
  }
  if (entry.count >= 5) return false
  entry.count++
  return true
}

// Basic email format check
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 })
  }
  if (user.role !== 'manager' && user.role !== 'admin') {
    return NextResponse.json(
      { error: 'Manager role required to send invitations.' },
      { status: 403 }
    )
  }
  if (!user.dealership_id) {
    return NextResponse.json(
      { error: 'No dealership attached to your account.' },
      { status: 403 }
    )
  }
  if (!checkInviteLimit(user.id)) {
    return NextResponse.json(
      { error: 'Too many invitations sent this hour. Please try again later.' },
      { status: 429 }
    )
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

  const { email } = (body as { email?: unknown }) ?? {}

  if (typeof email !== 'string' || !isValidEmail(email.trim())) {
    return NextResponse.json(
      { error: 'A valid email address is required.' },
      { status: 400 }
    )
  }

  const trimmedEmail = email.trim().toLowerCase()

  // Supabase admin invite — sends magic-link email and creates the auth user
  const adminClient = createAdminClient()
  const { error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
    trimmedEmail,
    {
      data: {
        // Picked up by handle_new_user trigger when creating profiles row
        dealership_id: user.dealership_id,
        role: 'staff',
      },
    }
  )

  if (inviteError) {
    // "User already registered" is a known error — surface it clearly
    if (inviteError.message?.toLowerCase().includes('already')) {
      return NextResponse.json(
        {
          error:
            'That email is already registered. Ask them to sign in and your manager can update their dealership in the admin panel.',
        },
        { status: 409 }
      )
    }
    console.error('[api/manager/invite] invite failed', inviteError)
    return NextResponse.json(
      { error: 'Could not send the invitation. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json(
    { ok: true, message: `Invitation sent to ${trimmedEmail}.` },
    { status: 200 }
  )
}
