/**
 * Grimsby Sales Coach — Saved replies: single-item operations
 *
 * DELETE /api/saved-replies/:id
 *   Deletes the saved reply with the given id, provided it belongs to the
 *   signed-in user. RLS on saved_replies enforces ownership; the explicit
 *   user_id filter here is defence-in-depth.
 *
 * Returns 204 No Content on success.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params

  if (!id || typeof id !== 'string') {
    return NextResponse.json({ error: 'Missing reply id.' }, { status: 400 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json(
      { error: 'Sign in to manage your saved replies.' },
      { status: 401 }
    )
  }

  const { error } = await supabase
    .from('saved_replies')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id) // defence-in-depth — RLS already enforces this

  if (error) {
    console.error('[api/saved-replies/[id]] delete failed', error)
    return NextResponse.json(
      { error: 'Could not delete the reply right now. Please try again.' },
      { status: 500 }
    )
  }

  return new NextResponse(null, { status: 204 })
}
