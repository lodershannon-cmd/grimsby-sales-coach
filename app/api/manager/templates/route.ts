/**
 * Grimsby Sales Coach — Manager templates API
 *
 * POST   /api/manager/templates           — create a template
 * GET    /api/manager/templates           — list dealership's templates
 * PATCH  /api/manager/templates?id=...    — update title/body/category/active
 * DELETE /api/manager/templates?id=...    — soft delete (active = false)
 *
 * All endpoints require manager role + attached dealership.
 * RLS on manager_templates already enforces dealership scope, but we
 * double-check at the handler level for clean error messages.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const MAX_TITLE_LENGTH = 200
const MAX_BODY_LENGTH = 5000
const MAX_CATEGORY_LENGTH = 100

function bad(error: string, status = 400) {
  return NextResponse.json({ error }, { status })
}

async function requireManager() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: bad('Sign in required.', 401) as NextResponse, supabase: null, user: null, dealershipId: null }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, dealership_id')
    .eq('id', user.id)
    .single()

  const role = (profile?.role as string | undefined) ?? 'staff'
  if (role !== 'manager' && role !== 'admin') {
    return { error: bad('Manager access required.', 403) as NextResponse, supabase: null, user: null, dealershipId: null }
  }
  const dealershipId = (profile?.dealership_id as string | null) ?? null
  if (!dealershipId) {
    return { error: bad('No dealership attached to your profile.', 403) as NextResponse, supabase: null, user: null, dealershipId: null }
  }

  return { error: null, supabase, user, dealershipId }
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

  const { category, title, body: bodyText } = body as Record<string, unknown>

  if (typeof category !== 'string' || category.trim().length === 0) return bad('Category is required.')
  if (typeof title !== 'string' || title.trim().length === 0) return bad('Title is required.')
  if (typeof bodyText !== 'string' || bodyText.trim().length === 0) return bad('Body is required.')
  if (category.length > MAX_CATEGORY_LENGTH) return bad('Category too long.')
  if (title.length > MAX_TITLE_LENGTH) return bad('Title too long.')
  if (bodyText.length > MAX_BODY_LENGTH) return bad('Body too long.')

  const { data, error } = await auth.supabase
    .from('manager_templates')
    .insert({
      dealership_id: auth.dealershipId,
      category: category.trim().slice(0, MAX_CATEGORY_LENGTH),
      title: title.trim().slice(0, MAX_TITLE_LENGTH),
      body: bodyText.trim().slice(0, MAX_BODY_LENGTH),
      approved_by_user_id: auth.user.id,
      approved_at: new Date().toISOString(),
      active: true,
    })
    .select('id, category, title, body, active, created_at')
    .single()

  if (error) {
    console.error('[api/manager/templates POST] insert failed', error)
    return bad('Could not save the template.', 500)
  }

  return NextResponse.json({ template: data }, { status: 201 })
}

export async function GET() {
  const auth = await requireManager()
  if (auth.error) return auth.error

  const { data, error } = await auth.supabase
    .from('manager_templates')
    .select('id, category, title, body, active, created_at, updated_at')
    .eq('dealership_id', auth.dealershipId)
    .order('updated_at', { ascending: false })

  if (error) {
    console.error('[api/manager/templates GET] read failed', error)
    return bad('Could not load templates.', 500)
  }

  return NextResponse.json({ templates: data ?? [] })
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
  const { category, title, body: bodyText, active } = body as Record<string, unknown>

  if (category !== undefined) {
    if (typeof category !== 'string' || category.trim().length === 0) return bad('Invalid category.')
    patch.category = category.trim().slice(0, MAX_CATEGORY_LENGTH)
  }
  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length === 0) return bad('Invalid title.')
    patch.title = title.trim().slice(0, MAX_TITLE_LENGTH)
  }
  if (bodyText !== undefined) {
    if (typeof bodyText !== 'string' || bodyText.trim().length === 0) return bad('Invalid body.')
    patch.body = bodyText.trim().slice(0, MAX_BODY_LENGTH)
  }
  if (active !== undefined) {
    if (typeof active !== 'boolean') return bad('Invalid active.')
    patch.active = active
  }

  const { data, error } = await auth.supabase
    .from('manager_templates')
    .update(patch)
    .eq('id', id)
    .eq('dealership_id', auth.dealershipId)
    .select('id, category, title, body, active, updated_at')
    .single()

  if (error) {
    console.error('[api/manager/templates PATCH] update failed', error)
    return bad('Could not update the template.', 500)
  }

  return NextResponse.json({ template: data })
}

export async function DELETE(req: NextRequest) {
  const auth = await requireManager()
  if (auth.error) return auth.error

  const id = new URL(req.url).searchParams.get('id')
  if (!id) return bad('Missing id query param.')

  // Soft delete — mark inactive
  const { error } = await auth.supabase
    .from('manager_templates')
    .update({ active: false, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('dealership_id', auth.dealershipId)

  if (error) {
    console.error('[api/manager/templates DELETE] delete failed', error)
    return bad('Could not delete the template.', 500)
  }

  return NextResponse.json({ ok: true })
}
