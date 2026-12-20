/**
 * Grimsby Sales Coach — Saved replies API
 *
 * POST /api/saved-replies
 *   { session_id?: string, label: string, body: string }
 *
 * Saves a piece of coaching wording (typically the "Suggested wording" from
 * a 9-part response) so the user can pull it up later from /home or /saved.
 *
 * Auth required — uses the server Supabase client. RLS policies on
 * saved_replies enforce that users can only insert their own rows.
 *
 * GET /api/saved-replies
 *   → returns the signed-in user's latest 25 saved replies.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const MAX_LABEL_LEN = 200
const MAX_BODY_LEN = 5000

export async function POST(request: NextRequest) {
  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body.' },
      { status: 400 }
    )
  }

  if (!payload || typeof payload !== 'object') {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400 }
    )
  }

  const { session_id, label, body } = payload as {
    session_id?: unknown
    label?: unknown
    body?: unknown
  }

  if (typeof label !== 'string' || label.trim().length === 0) {
    return NextResponse.json({ error: 'label is required.' }, { status: 400 })
  }
  if (typeof body !== 'string' || body.trim().length === 0) {
    return NextResponse.json({ error: 'body is required.' }, { status: 400 })
  }
  if (label.length > MAX_LABEL_LEN || body.length > MAX_BODY_LEN) {
    return NextResponse.json(
      { error: 'label or body too long.' },
      { status: 400 }
    )
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json(
      { error: 'Sign in to save replies.' },
      { status: 401 }
    )
  }

  const { data, error } = await supabase
    .from('saved_replies')
    .insert({
      user_id: user.id,
      session_id: typeof session_id === 'string' ? session_id : null,
      label: label.trim().slice(0, MAX_LABEL_LEN),
      body: body.trim().slice(0, MAX_BODY_LEN),
    })
    .select('id, created_at')
    .single()

  if (error) {
    console.error('[api/saved-replies] insert failed', error)
    return NextResponse.json(
      { error: 'Could not save the reply right now.' },
      { status: 500 }
    )
  }

  return NextResponse.json(
    { id: data.id, created_at: data.created_at },
    { status: 201 }
  )
}

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ replies: [] })
  }

  const { data, error } = await supabase
    .from('saved_replies')
    .select('id, label, body, session_id, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(25)

  if (error) {
    console.error('[api/saved-replies] read failed', error)
    return NextResponse.json({ replies: [] }, { status: 200 })
  }

  return NextResponse.json({ replies: data ?? [] })
}
