'use client'

/**
 * Grimsby Sales Coach — Invite staff member form (client component)
 *
 * Submits to POST /api/manager/invite. On success shows a confirmation.
 * On failure shows the error message from the API.
 *
 * No customer PII — only an email address is submitted, to Supabase Auth.
 */

import { useState } from 'react'
import { CheckCircle, AlertTriangle, Send } from 'lucide-react'

export default function InviteStaffForm() {
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (sending || !email.trim()) return
    setSending(true)
    setSuccessMsg(null)
    setError(null)

    try {
      const res = await fetch('/api/manager/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(
          (data as { error?: string }).error ?? 'Could not send invitation.'
        )
      }
      setSuccessMsg(
        (data as { message?: string }).message ??
          `Invitation sent to ${email.trim()}.`
      )
      setEmail('')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-2">
        <label htmlFor="invite-email" className="sr-only">
          Staff member email address
        </label>
        <input
          id="invite-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setSuccessMsg(null)
            setError(null)
          }}
          placeholder="staffmember@dealership.co.za"
          required
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-colors"
        />
        <button
          type="submit"
          disabled={sending || !email.trim()}
          className="inline-flex items-center gap-1.5 bg-brand-navy text-white font-semibold px-4 py-2 rounded-lg text-sm hover:bg-brand-navy-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          {sending ? 'Sending…' : 'Invite'}
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-700">{successMsg}</p>
        </div>
      )}
    </form>
  )
}
