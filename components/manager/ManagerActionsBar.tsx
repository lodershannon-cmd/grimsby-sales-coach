'use client'

/**
 * Grimsby Sales Coach — Manager actions bar
 *
 * Three actions a manager can take on a flagged session:
 *   approve  — wording is fine, staff member can proceed.
 *   rewrite  — wording needs work; manager provides a note for the staff member.
 *   decline  — do not send / do not act on this. Manager note explains.
 *
 * POST /api/manager/approve with { session_id, action, manager_notes }.
 * Server writes to manager_approval_queue with status + reviewed_at.
 */

import { useState } from 'react'

type Action = 'approve' | 'rewrite' | 'decline'
type State = 'idle' | 'submitting' | 'submitted' | 'error'

export default function ManagerActionsBar({
  sessionId,
  existingStatus,
  existingNotes,
}: {
  sessionId: string
  existingStatus?: 'pending' | 'approved' | 'rewrite' | 'declined' | null
  existingNotes?: string | null
}) {
  const [action, setAction] = useState<Action | null>(null)
  const [notes, setNotes] = useState(existingNotes ?? '')
  const [state, setState] = useState<State>(
    existingStatus && existingStatus !== 'pending' ? 'submitted' : 'idle'
  )
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // If there's an existing decision, render it read-only with an option to re-open
  if (state === 'submitted' && existingStatus && existingStatus !== 'pending') {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-4">
        <p className="text-sm font-semibold text-green-900">
          Decision: {existingStatus.toUpperCase()}
        </p>
        {existingNotes && (
          <p className="text-sm text-green-800 mt-1 leading-relaxed">
            {existingNotes}
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setState('idle')
            setAction(null)
            setErrorMsg(null)
          }}
          className="text-xs text-green-700 underline mt-2 hover:text-green-900"
        >
          Change decision
        </button>
      </div>
    )
  }

  const submit = async () => {
    if (!action) return
    if ((action === 'rewrite' || action === 'decline') && notes.trim().length < 3) {
      setErrorMsg('Add a short note for the staff member.')
      return
    }
    setState('submitting')
    setErrorMsg(null)
    try {
      const res = await fetch('/api/manager/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          action,
          manager_notes: notes.trim() || null,
        }),
      })
      if (!res.ok) {
        let msg = 'Could not save the decision. Please try again.'
        try {
          const body = await res.json()
          if (body && typeof body.error === 'string') msg = body.error
        } catch { /* keep */ }
        setErrorMsg(msg)
        setState('error')
        return
      }
      setState('submitted')
    } catch {
      setErrorMsg('Could not reach the server. Please try again.')
      setState('error')
    }
  }

  if (state === 'submitted') {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-4">
        <p className="text-sm font-semibold text-green-900">✓ Decision saved.</p>
        <p className="text-xs text-green-700 mt-1">
          The staff member can see this in their coaching history.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">
        Manager decision
      </h3>

      <div className="grid grid-cols-3 gap-2 mb-3">
        <ActionButton
          label="Approve"
          color="green"
          selected={action === 'approve'}
          onClick={() => setAction('approve')}
        />
        <ActionButton
          label="Needs rewrite"
          color="amber"
          selected={action === 'rewrite'}
          onClick={() => setAction('rewrite')}
        />
        <ActionButton
          label="Decline"
          color="red"
          selected={action === 'decline'}
          onClick={() => setAction('decline')}
        />
      </div>

      <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5">
        Note to staff member{' '}
        {action === 'approve' && (
          <span className="text-gray-400 normal-case font-normal">(optional)</span>
        )}
        {(action === 'rewrite' || action === 'decline') && (
          <span className="text-red-500 normal-case font-normal">required</span>
        )}
      </label>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={3}
        maxLength={1000}
        placeholder={
          action === 'rewrite'
            ? 'e.g. "Take out the discount promise. Rephrase as: I\'ll check with my sales manager before confirming anything on price."'
            : action === 'decline'
              ? 'e.g. "Hold off — I\'ll handle this customer directly. Let\'s talk before you reply."'
              : 'Optional context for the staff member.'
        }
        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
      />

      {errorMsg && (
        <p className="text-xs text-red-700 mt-2">{errorMsg}</p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={!action || state === 'submitting'}
        className="w-full mt-3 rounded-lg bg-brand-navy text-white font-semibold py-2.5 text-sm hover:bg-brand-navy-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {state === 'submitting' ? 'Saving…' : 'Save decision'}
      </button>
    </div>
  )
}

function ActionButton({
  label,
  color,
  selected,
  onClick,
}: {
  label: string
  color: 'green' | 'amber' | 'red'
  selected: boolean
  onClick: () => void
}) {
  const palette =
    color === 'green'
      ? selected
        ? 'border-green-500 bg-green-50 text-green-800'
        : 'border-gray-200 bg-white text-gray-700 hover:border-green-300'
      : color === 'amber'
        ? selected
          ? 'border-amber-500 bg-amber-50 text-amber-800'
          : 'border-gray-200 bg-white text-gray-700 hover:border-amber-300'
        : selected
          ? 'border-red-500 bg-red-50 text-red-800'
          : 'border-gray-200 bg-white text-gray-700 hover:border-red-300'
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-sm font-semibold rounded-lg border-2 py-2 transition-colors ${palette}`}
    >
      {label}
    </button>
  )
}
