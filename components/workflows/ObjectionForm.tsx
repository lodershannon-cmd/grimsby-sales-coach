'use client'

import { useState } from 'react'
import {
  OBJECTION_STAGE_LABELS,
  OBJECTION_TYPE_LABELS,
  ObjectionResponse,
  ObjectionStage,
  ObjectionType,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import { checkForSensitiveData, redactText } from '@/lib/safetyFilters'
import { track } from '@/lib/posthog'
import ObjectionResponseDisplay from './ObjectionResponse'

type Phase = 'input' | 'loading' | 'response'

const LOADING_MESSAGES = [
  'Reading the objection…',
  'Working out what the customer probably means…',
  'Drafting the response wording…',
  'Picking the right questions to ask…',
  'Adding what NOT to say…',
  'Finalising the manager-check guidance…',
]

export default function ObjectionForm() {
  const [phase, setPhase] = useState<Phase>('input')
  const [role, setRole] = useState<UserRole | null>(null)
  const [objectionType, setObjectionType] = useState<ObjectionType | null>(null)
  const [stage, setStage] = useState<ObjectionStage | null>(null)
  const [vehicleInterest, setVehicleInterest] = useState('')
  const [customerWords, setCustomerWords] = useState('')
  const [notes, setNotes] = useState('')
  const [response, setResponse] = useState<ObjectionResponse | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0])

  const safetyResult = checkForSensitiveData(
    `${vehicleInterest} ${customerWords} ${notes}`
  )
  const safetyBlocked = safetyResult.hasIssue

  const canSubmit =
    !!role &&
    !!objectionType &&
    !!stage &&
    vehicleInterest.trim().length > 0 &&
    customerWords.trim().length >= 5 &&
    !safetyBlocked

  const handleSubmit = async () => {
    if (!canSubmit) {
      if (!role || !objectionType || !stage) setValidationError('Please fill in every option above.')
      else if (vehicleInterest.trim().length === 0)
        setValidationError('Tell the coach what vehicle is involved.')
      else if (customerWords.trim().length < 5)
        setValidationError("Tell the coach what the customer actually said (at least a few words).")
      else if (safetyBlocked)
        setValidationError('Please remove personal information before submitting.')
      return
    }
    setValidationError(null)
    setPhase('loading')
    track('workflow_started', { workflow: 'objection', objection_type: objectionType!, stage: stage! })

    let i = 0
    setLoadingMessage(LOADING_MESSAGES[0])
    const interval = setInterval(() => {
      i = Math.min(i + 1, LOADING_MESSAGES.length - 1)
      setLoadingMessage(LOADING_MESSAGES[i])
    }, 2000)

    try {
      const apiRes = await fetch('/api/workflow/objection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          objectionType,
          stage,
          vehicleInterest: vehicleInterest.trim(),
          customerWords: customerWords.trim(),
          notes: notes.trim(),
        }),
      })
      clearInterval(interval)

      if (!apiRes.ok) {
        let msg = 'The coach is unavailable right now. Please try again.'
        try {
          const errBody = await apiRes.json()
          if (errBody && typeof errBody.error === 'string') msg = errBody.error
        } catch { /* keep default */ }
        setPhase('input')
        setValidationError(msg)
        return
      }
      const envelope = (await apiRes.json()) as ObjectionResponse & {
        sessionId?: string | null
      }
      setSessionId(envelope.sessionId ?? null)
      const { sessionId: _ignored, ...pure } = envelope
      setResponse(pure as ObjectionResponse)
      setPhase('response')
      track('workflow_completed', { workflow: 'objection', manager_check: (pure as ObjectionResponse).managerApprovalWarning.trim().length > 0 })
    } catch (err) {
      clearInterval(interval)
      console.error('[objection] submit failed', err)
      setPhase('input')
      setValidationError('Could not reach the coach. Check your connection and try again.')
    }
  }

  const handleReset = () => {
    setPhase('input')
    setResponse(null)
    setSessionId(null)
    setValidationError(null)
    setCustomerWords('')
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

  if (phase === 'response' && response && objectionType && stage) {
    return (
      <ObjectionResponseDisplay
        response={response}
        sessionId={sessionId}
        objectionType={objectionType}
        stage={stage}
        onReset={handleReset}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Role */}
      <section role="group" aria-labelledby="obj-role-label">
        <p id="obj-role-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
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

      {/* Objection type */}
      <section role="group" aria-labelledby="obj-type-label">
        <p id="obj-type-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          What&apos;s the objection?
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {(Object.keys(OBJECTION_TYPE_LABELS) as ObjectionType[]).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={objectionType === t}
              onClick={() => setObjectionType(t)}
              className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                objectionType === t
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {OBJECTION_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </section>

      {/* Stage */}
      <section role="group" aria-labelledby="obj-stage-label">
        <p id="obj-stage-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Where are you in the deal?
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(OBJECTION_STAGE_LABELS) as ObjectionStage[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={stage === s}
              onClick={() => setStage(s)}
              className={`text-left px-3 py-2.5 rounded-lg border text-sm transition-colors ${
                stage === s
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {OBJECTION_STAGE_LABELS[s]}
            </button>
          ))}
        </div>
      </section>

      {/* Vehicle interest */}
      <section>
        <label
          htmlFor="vehicleInterest"
          className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2"
        >
          Vehicle the customer is interested in
        </label>
        <input
          id="vehicleInterest"
          type="text"
          value={vehicleInterest}
          onChange={(e) => setVehicleInterest(e.target.value)}
          placeholder="e.g. used Hilux, new Polo Vivo, new Fortuner"
          maxLength={120}
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent"
        />
      </section>

      {/* Customer's words */}
      <section>
        <label
          htmlFor="customerWords"
          className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2"
        >
          What did the customer actually say?
        </label>
        <textarea
          id="customerWords"
          value={customerWords}
          onChange={(e) => setCustomerWords(e.target.value)}
          rows={3}
          maxLength={600}
          placeholder='e.g. "The other dealership is offering R5,000 less on the same Polo."'
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
        />
        <p className="text-xs text-gray-400 mt-1">Anonymise — no customer name.</p>
      </section>

      {/* Notes (optional) */}
      <section>
        <label
          htmlFor="notes"
          className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2"
        >
          Anything else the coach should know? <span className="font-normal text-gray-400">(optional)</span>
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          maxLength={1200}
          placeholder="Part-exchange is involved. Customer mentioned a competitor written quote. Sales manager not on the floor today."
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
        />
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
            onClick={() => {
              setVehicleInterest(redactText(vehicleInterest))
              setCustomerWords(redactText(customerWords))
              setNotes(redactText(notes))
              track('redaction_applied', { workflow: 'objection' })
            }}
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

      <button
        type="button"
        disabled={!canSubmit}
        onClick={handleSubmit}
        className="w-full rounded-xl bg-brand-navy text-white font-bold py-3.5 text-base hover:bg-brand-navy-dark transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Handle this objection
      </button>
    </div>
  )
}
