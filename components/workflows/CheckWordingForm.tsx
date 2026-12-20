'use client'

import { useState } from 'react'
import {
  CheckWordingResponse,
  DRAFT_TYPE_LABELS,
  DraftType,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import CheckWordingResponseDisplay from './CheckWordingResponse'

type Phase = 'input' | 'loading' | 'response'

const LOADING_MESSAGES = [
  'Reading your draft…',
  'Checking for commercial promises…',
  'Checking for admissions of fault…',
  'Checking the manager-routing…',
  'Writing the safer version…',
  'Finalising the check…',
]

export default function CheckWordingForm() {
  const [phase, setPhase] = useState<Phase>('input')
  const [role, setRole] = useState<UserRole | null>(null)
  const [draftType, setDraftType] = useState<DraftType | null>(null)
  const [draftText, setDraftText] = useState('')
  const [context, setContext] = useState('')
  const [response, setResponse] = useState<CheckWordingResponse | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0])

  const safetyResult = checkForSensitiveData(`${draftText} ${context}`)
  const safetyBlocked = safetyResult.hasIssue
  const canSubmit = !!role && !!draftType && draftText.trim().length >= 5 && !safetyBlocked

  const handleSubmit = async () => {
    if (!canSubmit) {
      if (!role || !draftType) setValidationError('Pick your role and the draft type.')
      else if (draftText.trim().length < 5) setValidationError('Paste a draft to check (at least a few words).')
      else if (safetyBlocked) setValidationError('Please remove personal information before submitting.')
      return
    }
    setValidationError(null)
    setPhase('loading')
    let i = 0
    setLoadingMessage(LOADING_MESSAGES[0])
    const interval = setInterval(() => {
      i = Math.min(i + 1, LOADING_MESSAGES.length - 1)
      setLoadingMessage(LOADING_MESSAGES[i])
    }, 1800)

    try {
      const apiRes = await fetch('/api/workflow/check-wording', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role, draftType,
          draftText: draftText.trim(),
          context: context.trim(),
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
      const envelope = (await apiRes.json()) as CheckWordingResponse & {
        sessionId?: string | null
      }
      setSessionId(envelope.sessionId ?? null)
      const { sessionId: _ignored, ...pure } = envelope
      setResponse(pure as CheckWordingResponse)
      setPhase('response')
    } catch (err) {
      clearInterval(interval)
      console.error('[check-wording] submit failed', err)
      setPhase('input')
      setValidationError('Could not reach the coach. Check your connection and try again.')
    }
  }

  const handleReset = () => {
    setPhase('input')
    setResponse(null)
    setSessionId(null)
    setValidationError(null)
    setDraftText('')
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

  if (phase === 'response' && response && draftType) {
    return (
      <CheckWordingResponseDisplay
        response={response}
        sessionId={sessionId}
        draftType={draftType}
        onReset={handleReset}
      />
    )
  }

  return (
    <div className="space-y-6">
      <section>
        <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Your role
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
            <button
              key={r}
              type="button"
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

      <section>
        <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          What type of draft is this?
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(DRAFT_TYPE_LABELS) as DraftType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setDraftType(t)}
              className={`text-left px-3 py-2.5 rounded-lg border text-sm transition-colors ${
                draftType === t
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {DRAFT_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </section>

      <section>
        <label htmlFor="draft" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Paste your draft below
        </label>
        <textarea
          id="draft"
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          rows={6}
          maxLength={2500}
          placeholder="Paste exactly what you're about to send, word for word."
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed font-mono"
        />
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-gray-400">No customer names or contact details — anonymise first.</p>
          <span className="text-xs text-gray-400 tabular-nums">{draftText.length}/2500</span>
        </div>
      </section>

      <section>
        <label htmlFor="context" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          What&apos;s the situation? <span className="font-normal text-gray-400">(optional)</span>
        </label>
        <textarea
          id="context"
          value={context}
          onChange={(e) => setContext(e.target.value)}
          rows={2}
          maxLength={1000}
          placeholder="e.g. Customer is unhappy about a delivery delay and threatening to cancel."
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
        />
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
        Check this wording
      </button>
    </div>
  )
}
