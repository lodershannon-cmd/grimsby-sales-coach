'use client'

/**
 * Grimsby Sales Coach — Profile form (client component)
 *
 * Allows the signed-in user to update their display name.
 * Role, seat status, and dealership are read-only and displayed for
 * reference only — admin changes go through the Supabase dashboard.
 *
 * No customer PII — this form only touches the user's own profile row.
 */

import { useState } from 'react'
import { CheckCircle, AlertTriangle } from 'lucide-react'

interface Props {
  initialDisplayName: string | null
  email: string | null
  role: string
  seatStatus: string
  dealershipName: string | null
}

const ROLE_LABELS: Record<string, string> = {
  staff: 'Staff',
  manager: 'Manager',
  admin: 'Admin',
}

const SEAT_LABELS: Record<string, { label: string; colour: string }> = {
  free: { label: 'Free account', colour: 'text-gray-600' },
  active: { label: 'Active seat', colour: 'text-green-700' },
  paused: { label: 'Seat paused', colour: 'text-amber-700' },
  cancelled: { label: 'Seat cancelled', colour: 'text-red-700' },
}

export default function ProfileForm({
  initialDisplayName,
  email,
  role,
  seatStatus,
  dealershipName,
}: Props) {
  const [displayName, setDisplayName] = useState(initialDisplayName ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const seat = SEAT_LABELS[seatStatus] ?? { label: seatStatus, colour: 'text-gray-600' }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    setSaved(false)
    setError(null)

    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ display_name: displayName }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(
          (data as { error?: string }).error ?? 'Could not save changes.'
        )
      }
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Read-only account info */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-4 shadow-sm">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          Account details
        </h2>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-0.5">
            Email
          </p>
          <p className="text-sm text-gray-800">{email ?? '—'}</p>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-0.5">
            Role
          </p>
          <p className="text-sm text-gray-800">
            {ROLE_LABELS[role] ?? role}
          </p>
          {role === 'staff' && (
            <p className="text-[10px] text-gray-400 mt-0.5">
              Role changes are made by your manager or admin.
            </p>
          )}
        </div>

        {dealershipName && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-0.5">
              Dealership
            </p>
            <p className="text-sm text-gray-800">{dealershipName}</p>
          </div>
        )}

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-0.5">
            Seat status
          </p>
          <p className={`text-sm font-semibold ${seat.colour}`}>
            {seat.label}
          </p>
        </div>
      </div>

      {/* Editable display name */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-4">
          Display name
        </h2>
        <p className="text-xs text-gray-500 mb-3 leading-relaxed">
          This name is shown to your manager in the team dashboard. It is not
          shown to customers. Use your first name or a preferred name.
        </p>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label
              htmlFor="display-name"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              Your name
            </label>
            <input
              id="display-name"
              type="text"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value)
                setSaved(false)
                setError(null)
              }}
              maxLength={60}
              placeholder="e.g. James or James M."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-colors"
            />
            <p className="text-[10px] text-gray-400 mt-1 text-right">
              {displayName.length}/60
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {saved && (
            <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
              <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
              <p className="text-sm text-green-700">Display name saved.</p>
            </div>
          )}

          <button
            type="submit"
            disabled={saving || displayName.trim().length === 0}
            className="w-full bg-brand-navy text-white font-bold py-2.5 rounded-xl text-sm hover:bg-brand-navy-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {saving ? 'Saving…' : 'Save display name'}
          </button>
        </form>
      </div>

      {/* Sign out */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">
          Sign out
        </h2>
        <form action="/auth/sign-out" method="post">
          <button
            type="submit"
            className="w-full border border-gray-300 text-gray-700 font-semibold py-2.5 rounded-xl text-sm hover:bg-gray-50 transition-colors"
          >
            Sign out of Grimsby Sales Coach
          </button>
        </form>
      </div>
    </div>
  )
}
