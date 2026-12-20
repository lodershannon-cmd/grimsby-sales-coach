'use client'

/**
 * Grimsby Sales Coach — Deal Check manager panel
 *
 * A Deal Check is the sales executive's OWN debrief of a lost deal — a post-mortem,
 * not a customer-facing reply. So Approve / Needs rewrite / Decline (the gate
 * used for commercial coaching responses) is the wrong fit: you don't "approve"
 * or "decline" someone's reflection. This panel replaces those verbs with
 * post-mortem-appropriate actions — Reviewed / Coach in a 1-to-1 — and explains
 * to the manager what the Deal Check is for and how to use it.
 *
 * Reuses POST /api/manager/approve with action 'approve' (= "reviewed/seen") so
 * no schema change is needed; the manager's note carries the intent.
 */

import { useState } from 'react'
import { CheckCircle2, Users } from 'lucide-react'

type Kind = 'reviewed' | 'one_to_one'
type State = 'idle' | 'submitting' | 'submitted' | 'error'

export default function DealCheckManagerPanel({
  sessionId,
  existingStatus,
  existingNotes,
}: {
  sessionId: string
  existingStatus?: 'pending' | 'approved' | 'rewrite' | 'declined' | null
  existingNotes?: string | null
}) {
  const [kind, setKind] = useState<Kind | null>(null)
  const [note, setNote] = useState('')
  const [state, setState] = useState<State>(
    existingStatus && existingStatus !== 'pending' ? 'submitted' : 'idle'
  )
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Already reviewed — show read-only with a re-open option.
  if (state === 'submitted' && existingStatus && existingStatus !== 'pending') {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-4">
        <p className="text-sm font-semibold text-green-900">✓ Reviewed</p>
        {existingNotes && (
          <p className="text-sm text-green-800 mt-1 leading-relaxed">{existingNotes}</p>
        )}
        <button
          type="button"
          onClick={() => {
            setState('idle')
            setKind(null)
            setErrorMsg(null)
          }}
          className="text-xs text-green-700 underline mt-2 hover:text-green-900"
        >
          Update note
        </button>
      </div>
    )
  }

  const submit = async () => {
    if (!kind) return
    setState('submitting')
    setErrorMsg(null)
    const lead =
      kind === 'one_to_one'
        ? 'Let’s go through this one together — I’ll set up a quick 1-to-1.'
        : 'Reviewed your debrief — good that you ran it.'
    const finalNote = note.trim() ? `${lead} ${note.trim()}` : lead
    try {
      const res = await fetch('/api/manager/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: sessionId,
          action: 'approve',
          manager_notes: finalNote,
        }),
      })
      if (!res.ok) {
        let msg = 'Could not save. Please try again.'
        try {
          const b = await res.json()
          if (b && typeof b.error === 'string') msg = b.error
        } catch {
          /* keep */
        }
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
        <p className="text-sm font-semibold text-green-900">✓ Reviewed.</p>
        <p className="text-xs text-green-700 mt-1">
          Your note is in the sales executive’s coaching history.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      {/* What this is — and the benefit to the manager */}
      <div className="rounded-lg bg-brand-navy/5 border border-brand-navy/10 px-4 py-3 mb-4">
        <p className="text-xs font-bold uppercase tracking-wide text-brand-navy mb-1">
          What this is — and why it helps you
        </p>
        <p className="text-sm text-gray-700 leading-relaxed">
          This is the sales executive’s own debrief of a deal they lost — it shows where the road
          to the sale actually broke down. There’s nothing to approve or reject here. Use it to{' '}
          <strong>coach the gap, not police the sales exec</strong>: review it, and if it’s worth it,
          book a quick 1-to-1. Across your team these add up to a clear picture of where deals
          leak — so your coaching hits the real problem.
        </p>
      </div>

      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-3">
        Your response
      </h3>
      <div className="grid grid-cols-2 gap-2 mb-3">
        <button
          type="button"
          onClick={() => setKind('reviewed')}
          className={`text-sm font-semibold rounded-lg border-2 py-2 transition-colors flex items-center justify-center gap-1.5 ${
            kind === 'reviewed'
              ? 'border-green-500 bg-green-50 text-green-800'
              : 'border-gray-200 bg-white text-gray-700 hover:border-green-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" /> Reviewed
        </button>
        <button
          type="button"
          onClick={() => setKind('one_to_one')}
          className={`text-sm font-semibold rounded-lg border-2 py-2 transition-colors flex items-center justify-center gap-1.5 ${
            kind === 'one_to_one'
              ? 'border-brand-navy bg-brand-navy/5 text-brand-navy'
              : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
          }`}
        >
          <Users className="w-4 h-4" /> Coach in a 1-to-1
        </button>
      </div>

      <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5">
        Note for the sales executive{' '}
        <span className="text-gray-400 normal-case font-normal">(optional)</span>
      </label>
      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={3}
        maxLength={1000}
        placeholder="e.g. Good debrief — let’s run the price-gap play together on the next one."
        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
      />

      {errorMsg && <p className="text-xs text-red-700 mt-2">{errorMsg}</p>}

      <button
        type="button"
        onClick={submit}
        disabled={!kind || state === 'submitting'}
        className="w-full mt-3 rounded-lg bg-brand-navy text-white font-semibold py-2.5 text-sm hover:bg-brand-navy-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {state === 'submitting' ? 'Saving…' : 'Save'}
      </button>
    </div>
  )
}
