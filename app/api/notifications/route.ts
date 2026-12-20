/**
 * Grimsby Sales Coach — Notifications API
 *
 * GET /api/notifications
 *   Returns the signed-in user's 25 most recent notifications, ordered
 *   newest first, along with a total unread count.
 *   Response: { notifications: NotificationRow[], unread_count: number }
 *
 * PATCH /api/notifications
 *   Marks all of the signed-in user's unread notifications as read.
 *   Body: (empty — marks ALL unread for the user)
 *   Response: { updated: number }
 *
 * Auth required for both. Anonymous users get 401.
 * No customer PII is stored in notifications — only internal refs.
 */

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export type NotificationRow = {
  id: string
  notification_type: string
  title: string
  body: string
  read: boolean
  read_at: string | null
  created_at: string
  lead_save_record_id: string | null
}

async function getAuthUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
}

export async function GET() {
  const { supabase, user } = await getAuthUser()

  if (!user) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401 }
    )
  }

  const { data, error } = await supabase
    .from('notifications')
    .select(
      'id, notification_type, title, body, read, read_at, created_at, lead_save_record_id'
    )
    .eq('recipient_user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(25)

  if (error) {
    console.error('[api/notifications] GET failed', error)
    return NextResponse.json(
      { error: 'Could not load notifications right now.' },
      { status: 500 }
    )
  }

  const notifications = (data ?? []) as NotificationRow[]
  const unread_count = notifications.filter((n) => !n.read).length

  return NextResponse.json({ notifications, unread_count })
}

export async function PATCH() {
  const { supabase, user } = await getAuthUser()

  if (!user) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401 }
    )
  }

  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from('notifications')
    .update({ read: true, read_at: now })
    .eq('recipient_user_id', user.id)
    .eq('read', false)
    .select('id')

  if (error) {
    console.error('[api/notifications] PATCH failed', error)
    return NextResponse.json(
      { error: 'Could not mark notifications as read.' },
      { status: 500 }
    )
  }

  return NextResponse.json({ updated: (data ?? []).length })
}
