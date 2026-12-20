/**
 * Grimsby Sales Coach — Manager dealership rules API
 *
 * POST   /api/manager/rules           — create a rule
 * GET    /api/manager/rules           — list dealership's rules
 * PATCH  /api/manager/rules?id=...    — update rule_key / rule_text / active
 * DELETE /api/manager/rules?id=...    — soft delete (active = false)
 *
 * Manager / admin role required. RLS already scopes by dealership.
 *
 * Note: the unique index `dealership_rules_unique_active` enforces that
 * within a single dealership, only ONE row per rule_key can be active at
 * a time. Re-creating with the same key while another active row exists
 * will fail at the DB. We surface a friendly error.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const MAX_KEY_LENGTH = 80
const MAX_TEXT_LENGTH = 4000

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status })
}

async function requireManager() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return {
      error: bad('Sign in required.', 401) as NextResponse,
      supabase: null,
      user: null,
      dealershipId: null,
    }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, dealership_id')
    .eq('id', user.id)
    .single()

  const role = (profile?.role as string | undefined) ?? 'staff'
  if (role !== 'manager' && role !== 'admin') {
    return {
      error: bad('Manager access required.', 403) as NextResponse,
      supabase: null,
      user: null,
      dealershipId: null,
    }
  }
  const dealershipId = (profile?.dealership_id as string | null) ?? null
  if (!dealershipId) {
    return {
      error: bad('No dealership attached to your profile.', 403) as NextResponse,
      supabase: null,
      user: null,
      dealershipId: null,
    }
  }

  return { error: null, supabase, user, dealershipId }
}

function slugifyKey(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, MAX_KEY_LENGTH)
}

export async function POST(req: NextRequest) {
  const auth = await requireManager()
  if (auth.error) return auth.error

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return bad('Invalid JSON body.')
  }
  if (!body || typeof body !== 'object') return bad('Invalid request body.')

  const { rule_key, rule_text } = body as Record<string, unknown>

  if (typeof rule_text !== 'string' || rule_text.trim().length === 0) {
    return bad('Rule text is required.')
  }
  if (rule_text.length > MAX_TEXT_LENGTH) return bad('Rule text too long.')

  // rule_key is optional input — derive from text if not provided
  let key: string
  if (typeof rule_key === 'string' && rule_key.trim().length > 0) {
    key = slugifyKey(rule_key)
  } else {
    // First few words of rule_text
    key = slugifyKey(rule_text.split(/\s+/).slice(0, 6).join(' '))
  }
  if (!key) key = 'rule'

  const { data, error } = await auth.supabase
    .from('dealership_rules')
    .insert({
      dealership_id: auth.dealershipId,
      rule_key: key,
      rule_text: rule_text.trim().slice(0, MAX_TEXT_LENGTH),
      active: true,
    })
    .select('id, rule_key, rule_text, active, created_at')
    .single()

  if (error) {
    console.error('[api/manager/rules POST] insert failed', error)
    // Likely uniqueness conflict — rename the key with a suffix
    if ((error as { code?: string }).code === '23505') {
      return bad(
        'A rule with that key already exists. Edit the existing one or give this rule a different name.',
        409
      )
    }
    return bad('Could not save the rule.', 500)
  }

  return NextResponse.json({ rule: data }, { status: 201 })
}

export async function GET() {
  const auth = await requireManager()
  if (auth.error) return auth.error

  const { data, error } = await auth.supabase
    .from('dealership_rules')
    .select('id, rule_key, rule_text, active, created_at, updated_at')
    .eq('dealership_id', auth.dealershipId)
    .order('updated_at', { ascending: false })

  if (error) {
    console.error('[api/manager/rules GET] read failed', error)
    return bad('Could not load rules.', 500)
  }

  return NextResponse.json({ rules: data ?? [] })
}

export async function PATCH(req: NextRequest) {
  const auth = await requireManager()
  if (auth.error) return auth.error

  const id = new URL(req.url).searchParams.get('id')
  if (!id) return bad('Missing id query param.')

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return bad('Invalid JSON body.')
  }
  if (!body || typeof body !== 'object') return bad('Invalid request body.')

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
  const { rule_key, rule_text, active } = body as Record<string, unknown>

  if (rule_key !== undefined) {
    if (typeof rule_key !== 'string' || rule_key.trim().length === 0) {
      return bad('Invalid rule_key.')
    }
    patch.rule_key = slugifyKey(rule_key) || 'rule'
  }
  if (rule_text !== undefined) {
    if (typeof rule_text !== 'string' || rule_text.trim().length === 0) {
      return bad('Invalid rule_text.')
    }
    patch.rule_text = rule_text.trim().slice(0, MAX_TEXT_LENGTH)
  }
  if (active !== undefined) {
    if (typeof active !== 'boolean') return bad('Invalid active.')
    patch.active = active
  }

  const { data, error } = await auth.supabase
    .from('dealership_rules')
    .update(patch)
    .eq('id', id)
    .eq('dealership_id', auth.dealershipId)
    .select('id, rule_key, rule_text, active, updated_at')
    .single()

  if (error) {
    console.error('[api/manager/rules PATCH] update failed', error)
    if ((error as { code?: string }).code === '23505') {
      return bad(
        'A rule with that key already exists. Pick a different name.',
        409
      )
    }
    return bad('Could not update the rule.', 500)
  }

  return NextResponse.json({ rule: data })
}

export async function DELETE(req: NextRequest) {
  const auth = await requireManager()
  if (auth.error) return auth.error

  const id = new URL(req.url).searchParams.get('id')
  if (!id) return bad('Missing id query param.')

  const { error } = await auth.supabase
    .from('dealership_rules')
    .update({ active: false, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('dealership_id', auth.dealershipId)

  if (error) {
    console.error('[api/manager/rules DELETE] delete failed', error)
    return bad('Could not delete the rule.', 500)
  }

  return NextResponse.json({ ok: true })
}
