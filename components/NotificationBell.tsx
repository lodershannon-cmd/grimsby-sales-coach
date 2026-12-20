'use client'

/**
 * Grimsby Sales Coach — Notification bell (Header widget)
 *
 * Standalone client component. Fetches the user's unread notification count
 * on mount, shows a red badge when count > 0, and links to /notifications.
 * Polling every 60 s keeps the count fresh during a session without needing
 * a websocket.
 *
 * Intentionally self-contained so it can be dropped into the Header as a
 * single-line addition without altering Header's existing state logic.
 */

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'

export default function NotificationBell() {
  const [unread, setUnread] = useState(0)
  const [ready, setReady] = useState(false)

  async function fetchCount() {
    try {
      const res = await fetch('/api/notifications', { credentials: 'include' })
      if (!res.ok) return // Not signed in or error — stay silent
      const body = (await res.json()) as { unread_count?: number }
      setUnread(body.unread_count ?? 0)
      setReady(true)
    } catch {
      // Network error — stay silent; don't break the header
    }
  }

  useEffect(() => {
    fetchCount()
    const interval = setInterval(fetchCount, 60_000) // refresh every 60 s
    return () => clearInterval(interval)
  }, [])

  if (!ready) return null // Don't show anything until we have data

  return (
    <Link
      href="/notifications"
      className="relative inline-flex items-center justify-center w-8 h-8 rounded-full text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
      aria-label={unread > 0 ? `${unread} unread notifications` : 'Notifications'}
      title="Notifications"
    >
      <Bell className="w-4.5 h-4.5" />
      {unread > 0 && (
        <span
          className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5 leading-none"
          aria-hidden="true"
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  )
}
