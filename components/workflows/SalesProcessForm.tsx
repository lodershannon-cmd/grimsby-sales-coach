'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  ROLE_LABELS,
  SALES_STAGE_LABELS,
  SalesProcessResponse,
  SalesStage,
  UserRole,
} from '@/lib/types'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { track } from '@/lib/posthog'
import SalesProcessResponseDisplay from './SalesProcessResponse'

type Phase = 'input' | 'loading' | 'response'

const LOADING_MESSAGES = [
  'Picking the right framing for this stage…',
  'Sequencing the steps…',
  'Choosing the right qualifying questions…',
  'Listing the things to confirm with your manager…',
  'Noting common mistakes at this stage…',
  'Finalising the stage guide…',
]

const VALID_STAGE_KEYS = Object.keys(SALES_STAGE_LABELS) as SalesStage[]

function isValidStage(v: string | null): v is SalesStage {
  return v !== null && (VALID_STAGE_KEYS as string[]).includes(v)
}

// Suspense wrapper required by Next.js 14 for useSearchParams in client components.
export default function SalesProcessForm() {
  return (
    <Suspense fallback={null}>
      <SalesProcessFormInner />
    </Suspense>
  )
}

function SalesProcessFormInner() {
  const searchParams = useSearchParams()
  const stageParam = searchParams?.get('stage') ?? null
  const initialStage: SalesStage | null = isValidStage(stageParam) ? stageParam : null

  const [phase, setPhase] = useState<Phase>('input')
  const [role, setRole] = useState<UserRole | null>(null)
  const [stage, setStage] = useState<SalesStage | null>(initialStage)
  const [context, setContext] = useState('')
  const [response, setResponse] = useState<SalesProcessResponse | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0])

  const safetyResult = checkForSensitiveData(context)
  const safetyBlocked = safetyResult.hasIssue
  const canSubmit = !!role && !!stage && !safetyBlocked

  const handleSubmit = async () => {
    if (!canSubmit) {
      if (!role || !stage) setValidationError('Pick your role and the stage you want to work on.')
      else if (safetyBlocked) setValidationError('Please remove personal information before submitting.')
      return
    }
    setValidationError(null)
    setPhase('loading')
    track('workflow_started', { workflow: 'sales_process', stage: stage! })
    let i = 0
    setLoadingMessage(LOADING_MESSAGES[0])
    const interval = setInterval(() => {
      i = Math.min(i + 1, LOADING_MESSAGES.length - 1)
      setLoadingMessage(LOADING_MESSAGES[i])
    }, 2000)

    try {
      const apiRes = await fetch('/api/workflow/sales-process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, stage, context: context.trim() }),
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
      const envelope = (await apiRes.json()) as SalesProcessResponse & {
        sessionId?: string | null
      }
      setSessionId(envelope.sessionId ?? null)
      const { sessionId: _ignored, ...pure } = envelope
      setResponse(pure as SalesProcessResponse)
      setPhase('response')
      track('workflow_completed', { workflow: 'sales_process' })
    } catch (err) {
      clearInterval(interval)
      console.error('[sales-process] submit failed', err)
      setPhase('input')
      setValidationError('Could not reach the coach. Check your connection and try again.')
    }
  }

  const handleReset = () => {
    setPhase('input')
    setResponse(null)
    setSessionId(null)
    setValidationError(null)
    setContext('')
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

  if (phase === 'response' && response && stage) {
    return (
      <SalesProcessResponseDisplay
        response={response}
        sessionId={sessionId}
        stage={stage}
        onReset={handleReset}
      />
    )
  }

  return (
    <div className="space-y-6">
      <section role="group" aria-labelledby="sp-role-label">
        <p id="sp-role-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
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

      <section role="group" aria-labelledby="sp-stage-label">
        <p id="sp-stage-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Which stage of the sale?
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {(Object.keys(SALES_STAGE_LABELS) as SalesStage[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={stage === s}
              onClick={() => setStage(s)}
              className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                stage === s
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {SALES_STAGE_LABELS[s]}
            </button>
          ))}
        </div>
      </section>

      <section>
        <label htmlFor="context" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Anything specific about today? <span className="font-normal text-gray-400">(optional)</span>
        </label>
        <textarea
          id="context"
          value={context}
          onChange={(e) => setContext(e.target.value)}
          rows={3}
          maxLength={1200}
          placeholder="First customer of the day. Walked in cold, no appointment, looking at the used Hilux range."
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
        Get my stage guide
      </button>
    </div>
  )
}
