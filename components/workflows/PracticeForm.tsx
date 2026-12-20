'use client'

import { useState } from 'react'
import {
  PRACTICE_MOMENT_LABELS,
  PracticeMoment,
  PracticeResponse,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { track } from '@/lib/posthog'
import PracticeResponseDisplay from './PracticeResponse'

type Phase = 'input' | 'loading' | 'response'

const LOADING_MESSAGES = [
  'Reading the scenario…',
  'Listening to your reply like a customer would…',
  'Marking the things you got right…',
  'Spotting what to refine…',
  'Drafting a stronger version…',
  'Finalising your score…',
]

export default function PracticeForm() {
  const [phase, setPhase] = useState<Phase>('input')
  const [role, setRole] = useState<UserRole | null>(null)
  const [moment, setMoment] = useState<PracticeMoment | null>(null)
  const [customerScenario, setCustomerScenario] = useState('')
  const [staffReply, setStaffReply] = useState('')
  const [response, setResponse] = useState<PracticeResponse | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0])

  const safetyResult = checkForSensitiveData(`${customerScenario} ${staffReply}`)
  const safetyBlocked = safetyResult.hasIssue
  const canSubmit =
    !!role && !!moment &&
    customerScenario.trim().length >= 20 &&
    staffReply.trim().length >= 5 &&
    !safetyBlocked

  const handleSubmit = async () => {
    if (!canSubmit) {
      if (!role || !moment) setValidationError('Pick your role and the practice moment.')
      else if (customerScenario.trim().length < 20)
        setValidationError('Describe the customer scenario in a bit more detail (at least 20 characters).')
      else if (staffReply.trim().length < 5)
        setValidationError('Type out the reply you would use (at least a few words).')
      else if (safetyBlocked) setValidationError('Please remove personal information before submitting.')
      return
    }
    setValidationError(null)
    setPhase('loading')
    track('workflow_started', { workflow: 'practice', moment: moment! })
    let i = 0
    setLoadingMessage(LOADING_MESSAGES[0])
    const interval = setInterval(() => {
      i = Math.min(i + 1, LOADING_MESSAGES.length - 1)
      setLoadingMessage(LOADING_MESSAGES[i])
    }, 2000)

    try {
      const apiRes = await fetch('/api/workflow/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role, moment,
          customerScenario: customerScenario.trim(),
          staffReply: staffReply.trim(),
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
      const envelope = (await apiRes.json()) as PracticeResponse & {
        sessionId?: string | null
      }
      setSessionId(envelope.sessionId ?? null)
      const { sessionId: _ignored, ...pure } = envelope
      setResponse(pure as PracticeResponse)
      setPhase('response')
      track('workflow_completed', { workflow: 'practice' })
    } catch (err) {
      clearInterval(interval)
      console.error('[practice] submit failed', err)
      setPhase('input')
      setValidationError('Could not reach the coach. Check your connection and try again.')
    }
  }

  const handleReset = () => {
    setPhase('input')
    setResponse(null)
    setSessionId(null)
    setValidationError(null)
    setStaffReply('')
    // Keep customerScenario so the staff member can try another reply to the same scenario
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

  if (phase === 'response' && response && moment) {
    return (
      <PracticeResponseDisplay
        response={response}
        sessionId={sessionId}
        moment={moment}
        onReset={handleReset}
      />
    )
  }

  return (
    <div className="space-y-6">
      <section role="group" aria-labelledby="prac-role-label">
        <p id="prac-role-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Your role
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={role === r}
              onClick={() => setRole(r)}
              className={`text-left p-3 rounded-lg border-2 text-sm transition-colors ${
                role === r
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {ROLE_LABELS[r]}
            </button>
          ))}
        </div>
      </section>

      <section role="group" aria-labelledby="prac-moment-label">
        <p id="prac-moment-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          What are you practising?
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {(Object.keys(PRACTICE_MOMENT_LABELS) as PracticeMoment[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={moment === m}
              onClick={() => setMoment(m)}
              className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                moment === m
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {PRACTICE_MOMENT_LABELS[m]}
            </button>
          ))}
        </div>
      </section>

      <section>
        <label htmlFor="scenario" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          1 — The customer scenario (anonymised)
        </label>
        <textarea
          id="scenario"
          value={customerScenario}
          onChange={(e) => setCustomerScenario(e.target.value)}
          rows={3}
          maxLength={1500}
          placeholder='e.g. "A walk-in customer asks about the new Polo on the showroom floor. They mention they are also looking at a Toyota Starlet at another dealership."'
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
        />
      </section>

      <section>
        <label htmlFor="reply" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          2 — Your reply (exactly what you would say or send)
        </label>
        <textarea
          id="reply"
          value={staffReply}
          onChange={(e) => setStaffReply(e.target.value)}
          rows={4}
          maxLength={1500}
          placeholder="Type your reply here, word for word, as you would actually say it."
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
        />
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-gray-400">No customer names or contact details.</p>
          <span className="text-xs text-gray-400 tabular-nums">{staffReply.length}/1500</span>
        </div>
      </section>

      {safetyBlocked && (
        <div className="rounded-lg border-2 border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
          <strong>Personal data detected:</strong> {safetyResult.message}
        </div>
      )}

      {validationError && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {validationError}
        </div>
      )}

      <button
        type="button"
        disabled={!canSubmit}
        onClick={handleSubmit}
        className="w-full rounded-xl bg-brand-navy text-white font-bold py-3.5 text-base hover:bg-brand-navy-dark transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Score my reply
      </button>
    </div>
  )
}
