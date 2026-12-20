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
 *   role                 — 'staff' | 'manager' (derived from job_title)
 *   job_title            — 'sales_executive' | 'sales_manager' | 'dealer_principal'
 *   dealership_name      — dealership name as typed
 *   dealership_brand     — OEM brand (Toyota, VW, etc.)
 *   dealership_city      — city/location
 *   preferred_language   — 'en' | 'zu' | 'xh'
 *   manager_rules        — optional escalation guidance (managers/DPs only)
 *   onboarding_complete  — set to true on success
 *
 * Privacy: no customer PII flows through this route. All fields are about the
 * staff member's own workplace context.
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth/session'
import { createClient } from '@/lib/supabase/server'

type JobTitle = 'sales_executive' | 'sales_manager' | 'dealer_principal'

const JOB_TITLE_TO_ROLE: Record<JobTitle, 'staff' | 'manager'> = {
  sales_executive: 'staff',
  sales_manager: 'manager',
  dealer_principal: 'manager',
}

const VALID_JOB_TITLES: JobTitle[] = [
  'sales_executive',
  'sales_manager',
  'dealer_principal',
]

const VALID_LANGUAGES = ['en', 'zu', 'xh']

export async function POST(req: NextRequest) {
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

  const {
    display_name,
    job_title,
    dealership_name,
    dealership_brand,
    dealership_city,
    preferred_language,
    manager_rules,
  } = (body as Record<string, unknown>) ?? {}

  // ── Validation ──────────────────────────────────────────────────────────────

  if (typeof display_name !== 'string' || display_name.trim().length === 0) {
    return NextResponse.json(
      { error: 'display_name is required.' },
      { status: 400 }
    )
  }

  if (!VALID_JOB_TITLES.includes(job_title as JobTitle)) {
    return NextResponse.json(
      { error: 'Invalid job_title.' },
      { status: 400 }
    )
  }

  if (typeof dealership_name !== 'string' || dealership_name.trim().length === 0) {
    return NextResponse.json(
      { error: 'dealership_name is required.' },
      { status: 400 }
    )
  }

  const lang =
    typeof preferred_language === 'string' &&
    VALID_LANGUAGES.includes(preferred_language)
      ? preferred_language
      : 'en'

  const role = JOB_TITLE_TO_ROLE[job_title as JobTitle]

  // ── Write to DB ──────────────────────────────────────────────────────────────

  const supabase = await createClient()

  const { error: dbError } = await supabase
    .from('profiles')
    .update({
      display_name: display_name.trim().slice(0, 60),
      role,
      job_title,
      dealership_name: dealership_name.trim().slice(0, 120),
      dealership_brand:
        typeof dealership_brand === 'string'
          ? dealership_brand.trim().slice(0, 60)
          : null,
      dealership_city:
        typeof dealership_city === 'string'
          ? dealership_city.trim().slice(0, 60)
          : null,
      preferred_language: lang,
      manager_rules:
        typeof manager_rules === 'string' && manager_rules.trim().length > 0
          ? manager_rules.trim().slice(0, 1000)
          : null,
      onboarding_complete: true,
    })
    .eq('id', user.id)

  if (dbError) {
    console.error('[api/onboard] POST failed', dbError)
    return NextResponse.json(
      { error: 'Could not save your details. Please try again.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ ok: true, role })
}
