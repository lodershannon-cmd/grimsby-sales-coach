'use client'

/**
 * Grimsby Sales Coach — Notifications list (client component)
 *
 * Renders the full list of notifications with a "Mark all read" action.
 * Manages read state locally after the PATCH so the UI updates immediately
 * without a full page reload. Unread items are visually highlighted.
 *
 * No customer PII is displayed — notifications reference internal refs only.
 */

import { useState } from 'react'
import { Bell, CheckCheck, AlertTriangle, Clock } from 'lucide-react'
import type { NotificationRow } from '@/app/api/notifications/route'

interface Props {
  initialNotifications: NotificationRow[]
}

const TYPE_META: Record<
  string,
  { label: string; icon: React.ReactNode; colour: string }
> = {
  follow_up_overdue_24h: {
    label: 'Follow-up overdue',
    icon: <Clock className="w-4 h-4" />,
    colour: 'text-amber-700 bg-amber-50 border-amber-200',
  },
  follow_up_overdue_48h: {
    label: 'Follow-up overdue',
    icon: <AlertTriangle className="w-4 h-4" />,
    colour: 'text-red-700 bg-red-50 border-red-200',
  },
  manager_intervention_required: {
    label: 'Manager action required',
    icon: <AlertTriangle className="w-4 h-4" />,
    colour: 'text-red-700 bg-red-50 border-red-200',
  },
  approval_pending: {
    label: 'Approval pending',
    icon: <Bell className="w-4 h-4" />,
    colour: 'text-brand-navy bg-blue-50 border-blue-200',
  },
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} ${h === 1 ? 'hour' : 'hours'} ago`
  const d = Math.floor(h / 24)
  if (d < 7) return `${d} ${d === 1 ? 'day' : 'days'} ago`
  return new Date(iso).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function NotificationsList({ initialNotifications }: Props) {
  const [notifications, setNotifications] =
    useState<NotificationRow[]>(initialNotifications)
  const [marking, setMarking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const unreadCount = notifications.filter((n) => !n.read).length

  async function handleMarkAllRead() {
    if (unreadCount === 0) return
    setMarking(true)
    setError(null)

    try {
      const res = await fetch('/api/notifications', { method: 'PATCH' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error((body as { error?: string }).error ?? 'Could not mark as read.')
      }
      const now = new Date().toISOString()
      setNotifications((prev) =>
        prev.map((n) => (n.read ? n : { ...n, read: true, read_at: now }))
      )
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      )
    } finally {
      setMarking(false)
    }
  }

  if (notifications.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 p-8 text-center">
        <Bell className="w-8 h-8 text-gray-300 mx-auto mb-3" />
        <p className="text-sm text-gray-600">No notifications yet.</p>
        <p className="text-xs text-gray-400 mt-1">
          Follow-up reminders and alerts will appear here when they are triggered.
        </p>
      </div>
    )
  }

  return (
    <>
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-500">
          {unreadCount > 0 ? `${unreadCount} unread` : 'All read'}
        </span>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            disabled={marking}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            {marking ? 'Marking…' : 'Mark all read'}
          </button>
        )}
      </div>

      {error && (
        <div className="mb-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <ul className="space-y-2">
        {notifications.map((notif) => {
          const meta = TYPE_META[notif.notification_type] ?? {
            label: notif.notification_type,
            icon: <Bell className="w-4 h-4" />,
            colour: 'text-gray-700 bg-gray-50 border-gray-200',
          }

          return (
            <li key={notif.id}>
              <div
                className={`rounded-xl border p-4 shadow-sm transition-colors ${
                  notif.read
                    ? 'bg-white border-gray-100'
                    : 'bg-blue-50/40 border-blue-100'
                }`}
              >
                {/* Type chip + time */}
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide border rounded-full px-2 py-0.5 ${meta.colour}`}
                  >
                    {meta.icon}
                    {meta.label}
                  </span>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {!notif.read && (
                      <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                    )}
                    <span className="text-[10px] text-gray-400">
                      {timeAgo(notif.created_at)}
                    </span>
                  </div>
                </div>

                {/* Title */}
                <p className="text-sm font-semibold text-brand-navy">
                  {notif.title}
                </p>

                {/* Body */}
                <p className="text-sm text-gray-700 mt-0.5 leading-relaxed">
                  {notif.body}
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      <p className="mt-4 text-xs text-gray-400 text-center">
        Showing {notifications.length} most recent. Notifications contain no
        customer personal information.
      </p>
    </>
  )
}
