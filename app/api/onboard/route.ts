/**
 * Grimsby Sales Coach — /api/onboard
 *
 * POST — Save onboarding data for the current authenticated user.
 *
 * Accepts the payload from OnboardingWizard and writes to the profiles table
 * (requires migration 0005_onboarding.sql to have been applied).
 *
 * Fields written:
 *   display_name         — first/preferred name
 *   dealership_name      — always D. M. Keith Grimsby
 *   dealership_brand     — Skoda, SEAT, CUPRA, Honda, BYD or a combination
 *   dealership_city      — always Grimsby
 *   (role and job_title come from the Team access list, never from the user)
 *   preferred_language   — 'en' (Grimsby is English only)
 *   onboarding_complete  — set to true on success
 *
 * Privacy: no customer PII flows through this route. All fields are about the
 * staff member's own workplace context.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

const VALID_BRANDS = [
  'Skoda',
  'SEAT',
  'CUPRA',
  'SEAT and CUPRA',
  'Honda',
  'BYD',
  'Honda and BYD',
  'All brands',
]

export async function POST(req: NextRequest) {
  const user = await getSessionUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorised.' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const { display_name, dealership_brand } = (body as Record<string, unknown>) ?? {}

  if (typeof display_name !== 'string' || display_name.trim().length === 0) {
    return NextResponse.json({ error: 'Please enter your first name.' }, { status: 400 })
  }
  if (typeof dealership_brand !== 'string' || !VALID_BRANDS.includes(dealership_brand)) {
    return NextResponse.json({ error: 'Please choose your brand.' }, { status: 400 })
  }

  // Role, job title and dealership are NOT taken from the user. A database
  // trigger (profiles_apply_access) sets them from the Dealer Principal's
  // Team access list on every write, so nobody can make themselves a manager.
  const supabase = await createClient()
  const { data, error: dbError } = await supabase
    .from('profiles')
    .update({
      display_name: display_name.trim().slice(0, 60),
      dealership_name: 'D. M. Keith Grimsby',
      dealership_brand,
      dealership_city: 'Grimsby',
      preferred_language: 'en',
      onboarding_complete: true,
    })
    .eq('id', user.id)
    .select('role, job_title')
    .single()

  if (dbError) {
    console.error('[api/onboard] POST failed', dbError)
    return NextResponse.json(
      { error: 'Could not save your details. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ ok: true, role: data?.role, job_title: data?.job_title })
}
