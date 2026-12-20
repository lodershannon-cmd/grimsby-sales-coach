'use client'

import { useState } from 'react'
import {
  COMPLAINT_OUTCOME_LABELS,
  COMPLAINT_STATUS_LABELS,
  COMPLAINT_TYPE_LABELS,
  COMPLAINT_URGENCY_LABELS,
  ComplaintDesiredOutcome,
  ComplaintResponse,
  ComplaintStatus,
  ComplaintType,
  ComplaintUrgency,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import { checkForSensitiveData, redactText } from '@/lib/safetyFilters'
import { track } from '@/lib/posthog'
import ComplaintResponseDisplay from './ComplaintResponse'

type Phase = 'input' | 'loading' | 'response'

const LOADING_MESSAGES = [
  'Reading the complaint…',
  'Lowering the temperature…',
  'Drafting an empathic, non-admitting apology…',
  'Sequencing the escalation steps…',
  'Adding mandatory manager-check guidance…',
  'Finalising the response…',
]

export default function ComplaintForm() {
  const [phase, setPhase] = useState<Phase>('input')
  const [role, setRole] = useState<UserRole | null>(null)
  const [complaintType, setComplaintType] = useState<ComplaintType | null>(null)
  const [status, setStatus] = useState<ComplaintStatus | null>(null)
  const [desiredOutcome, setDesiredOutcome] = useState<ComplaintDesiredOutcome | null>(null)
  const [urgency, setUrgency] = useState<ComplaintUrgency>('medium')
  const [notes, setNotes] = useState('')
  const [response, setResponse] = useState<ComplaintResponse | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0])

  const safetyResult = checkForSensitiveData(notes)
  const safetyBlocked = safetyResult.hasIssue

  const canSubmit =
    !!role && !!complaintType && !!status && !!desiredOutcome && !!urgency &&
    notes.trim().length >= 10 && !safetyBlocked

  const handleSubmit = async () => {
    if (!canSubmit) {
      if (!role || !complaintType || !status || !desiredOutcome)
        setValidationError('Please fill in every option above.')
      else if (notes.trim().length < 10)
        setValidationError('Tell the coach what happened (at least 10 characters).')
      else if (safetyBlocked) setValidationError('Please remove personal information before submitting.')
      return
    }
    setValidationError(null)
    setPhase('loading')
    track('workflow_started', { workflow: 'complaint', complaint_type: complaintType!, urgency })
    let i = 0
    setLoadingMessage(LOADING_MESSAGES[0])
    const interval = setInterval(() => {
      i = Math.min(i + 1, LOADING_MESSAGES.length - 1)
      setLoadingMessage(LOADING_MESSAGES[i])
    }, 2000)

    try {
      const apiRes = await fetch('/api/workflow/complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role, complaintType, status, desiredOutcome, urgency,
          notes: notes.trim(),
        }),
      })
      clearInterval(interval)
      if (!apiRes.ok) {
        let msg = 'The coach is unavailable right now. Please try again.'
        try {
          const errBody = await apiRes.json()
          if (errBody && typeof errBody.error === 'string') msg = errBody.error
        } catch { /* keep */ }
        setPhase('input')
        setValidationError(msg)
        return
      }
      const envelope = (await apiRes.json()) as ComplaintResponse & {
        sessionId?: string | null
      }
      setSessionId(envelope.sessionId ?? null)
      const { sessionId: _ignored, ...pure } = envelope
      setResponse(pure as ComplaintResponse)
      setPhase('response')
      track('workflow_completed', { workflow: 'complaint', manager_check: true })
    } catch (err) {
      clearInterval(interval)
      console.error('[complaint] submit failed', err)
      setPhase('input')
      setValidationError('Could not reach the coach. Check your connection and try again.')
    }
  }

  const handleReset = () => {
    setPhase('input')
    setResponse(null)
    setSessionId(null)
    setValidationError(null)
    setNotes('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (phase === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-brand-navy border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm font-semibold text-brand-navy">{loadingMessage}</p>
      </div>
    )
  }

  if (phase === 'response' && response && complaintType && status && desiredOutcome) {
    return (
      <ComplaintResponseDisplay
        response={response}
        sessionId={sessionId}
        complaintType={complaintType}
        status={status}
        urgency={urgency}
        onReset={handleReset}
      />
    )
  }

  return (
    <div className="space-y-6">
      <ChipGroup<UserRole>
        id="cmp-role"
        label="Your role"
        options={ROLE_LABELS as Record<UserRole, string>}
        value={role}
        onChange={setRole}
        columns={3}
      />

      <ChipGroup<ComplaintType>
        id="cmp-type"
        label="What's the complaint about?"
        options={COMPLAINT_TYPE_LABELS as Record<ComplaintType, string>}
        value={complaintType}
        onChange={setComplaintType}
        columns={1}
      />

      <ChipGroup<ComplaintStatus>
        id="cmp-status"
        label="Where are we with it?"
        options={COMPLAINT_STATUS_LABELS as Record<ComplaintStatus, string>}
        value={status}
        onChange={setStatus}
        columns={1}
      />

      <ChipGroup<ComplaintDesiredOutcome>
        id="cmp-outcome"
        label="What does the customer want?"
        options={COMPLAINT_OUTCOME_LABELS as Record<ComplaintDesiredOutcome, string>}
        value={desiredOutcome}
        onChange={setDesiredOutcome}
        columns={1}
      />

      <ChipGroup<ComplaintUrgency>
        id="cmp-urgency"
        label="Urgency"
        options={COMPLAINT_URGENCY_LABELS as Record<ComplaintUrgency, string>}
        value={urgency}
        onChange={setUrgency}
        columns={2}
      />

      <section>
        <label htmlFor="notes" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          What happened? (anonymise — no names or customer details)
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          maxLength={1500}
          placeholder="Customer collected a vehicle two weeks ago. Reports a recurring electrical issue and is unhappy about the time it's taken to resolve. Mentions cancelling the deal."
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
        />
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-gray-400">No customer names or contact details.</p>
          <span className="text-xs text-gray-400 tabular-nums">{notes.length}/1500</span>
        </div>
      </section>

      {safetyBlocked && (
        <div className="rounded-lg border-2 border-red-300 bg-red-50 px-4 py-3">
          <p className="text-sm font-bold text-red-800">Personal data detected</p>
          <p className="text-sm text-red-700 mt-0.5">{safetyResult.message}</p>
          <p className="text-xs text-red-600 mt-1 leading-relaxed">
            This may contain customer or personal information. Remove private details before continuing.
          </p>
          <button
            type="button"
            onClick={() => { setNotes(redactText(notes)); track('redaction_applied', { workflow: 'complaint' }) }}
            className="mt-2 text-xs font-bold text-red-800 underline hover:text-red-900 transition-colors"
          >
            Remove personal info automatically
          </button>
        </div>
      )}

      {validationError && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {validationError}
        </div>
      )}

      <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-xs text-amber-800">
        <strong>Heads up:</strong> Complaints always trigger a manager handover.
        You will see a manager-check banner on the response — please honour it.
      </div>

      <button
        type="button"
        disabled={!canSubmit}
        onClick={handleSubmit}
        className="w-full rounded-xl bg-brand-navy text-white font-bold py-3.5 text-base hover:bg-brand-navy-dark transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Handle this complaint
      </button>
    </div>
  )
}

/**
 * Local helper — render a labelled grid of selection chips with one-row
 * value tracking. Generic over the option key type so we get correct
 * narrowing in onChange.
 *
 * Accessibility: uses role="group" + aria-labelledby (not <label>) because
 * <label> does not associate with <button> children per WCAG 2.1.
 */
function ChipGroup<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
  columns,
}: {
  id: string
  label: string
  options: Record<T, string>
  value: T | null
  onChange: (v: T) => void
  columns: 1 | 2 | 3
}) {
  const labelId = `${id}-label`
  const colClass =
    columns === 1
      ? 'grid-cols-1'
      : columns === 2
        ? 'grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-3'
  return (
    <section role="group" aria-labelledby={labelId}>
      <p id={labelId} className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
        {label}
      </p>
      <div className={`grid ${colClass} gap-2`}>
        {(Object.keys(options) as T[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={value === k}
            onClick={() => onChange(k)}
            className={`text-left px-3 py-2.5 rounded-lg border text-sm transition-colors ${
              value === k
                ? 'border-brand-navy bg-brand-navy text-white'
                : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
            }`}
          >
            {options[k]}
          </button>
        ))}
      </div>
    </section>
  )
}
