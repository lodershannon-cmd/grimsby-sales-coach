'use client'

/**
 * Grimsby Sales Coach — Set or change your password
 *
 * After the first sign-in by email, a salesperson sets a password here and
 * signs in with it from then on, so the app is not held up by the limit on
 * sign-in emails. The password goes straight to Supabase Auth; the app never
 * stores or sees it.
 */

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AlertTriangle, CheckCircle2, KeyRound } from 'lucide-react'

export default function SetPasswordForm() {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setDone(false)
    if (password.length < 10) {
      setError('Use at least 10 characters.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setBusy(true)
    const { error: err } = await createClient().auth.updateUser({ password })
    setBusy(false)
    if (err) {
      setError(
        /reauth|recent/i.test(err.message)
          ? 'For security, sign out, sign back in with an email code, then set your password straight away.'
          : `Could not save your password: ${err.message}`
      )
      return
    }
    setPassword('')
    setConfirm('')
    setDone(true)
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
      <h2 className="text-base font-bold text-brand-navy flex items-center gap-2">
        <KeyRound className="w-4 h-4" /> Set your password
      </h2>
      <p className="text-xs text-gray-500 leading-relaxed">
        Set a password once, then sign in with the Password tab on any phone or laptop. You will not
        need a sign-in email again. Use at least 10 characters and do not use your work password.
      </p>
      <input
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="New password"
        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm"
      />
      <input
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder="Type it again"
        className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm"
      />
      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
      {done && (
        <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 text-blue-700 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-blue-800">Password saved. Next time, use the Password tab on the sign-in page.</p>
        </div>
      )}
      <button
        type="submit"
        disabled={busy}
        className="w-full bg-brand-navy text-white font-bold py-3 rounded-xl text-sm disabled:opacity-40"
      >
        {busy ? 'Saving…' : 'Save password'}
      </button>
    </form>
  )
}
