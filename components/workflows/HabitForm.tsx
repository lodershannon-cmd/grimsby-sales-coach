'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  HABIT_AREA_LABELS,
  HABIT_STATE_LABELS,
  HabitArea,
  HabitResponse,
  HabitState,
  ROLE_LABELS,
  UserRole,
} from '@/lib/types'
import { checkForSensitiveData } from '@/lib/safetyFilters'
import { track } from '@/lib/posthog'
import HabitResponseDisplay from './HabitResponse'

type Phase = 'input' | 'loading' | 'response'

const LOADING_MESSAGES = [
  'Thinking about the habit on the dealership floor…',
  'Picking one thing you can do today…',
  'Building the week checklist…',
  'Noting the common pitfalls…',
  'Finalising the coaching…',
]

const VALID_AREA_KEYS = Object.keys(HABIT_AREA_LABELS) as HabitArea[]

function isValidArea(v: string | null): v is HabitArea {
  return v !== null && (VALID_AREA_KEYS as string[]).includes(v)
}

// Suspense wrapper required by Next.js 14 for useSearchParams in client components.
export default function HabitForm() {
  return (
    <Suspense fallback={null}>
      <HabitFormInner />
    </Suspense>
  )
}

function HabitFormInner() {
  const searchParams = useSearchParams()
  const areaParam = searchParams?.get('area') ?? null
  const initialArea: HabitArea | null = isValidArea(areaParam) ? areaParam : null

  const [phase, setPhase] = useState<Phase>('input')
  const [role, setRole] = useState<UserRole | null>(null)
  const [habitArea, setHabitArea] = useState<HabitArea | null>(initialArea)
  const [state, setStateValue] = useState<HabitState | null>(null)
  const [challenge, setChallenge] = useState('')
  const [response, setResponse] = useState<HabitResponse | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0])

  const safetyResult = checkForSensitiveData(challenge)
  const safetyBlocked = safetyResult.hasIssue

  const canSubmit =
    !!role && !!habitArea && !!state && challenge.trim().length >= 3 && !safetyBlocked

  const handleSubmit = async () => {
    if (!canSubmit) {
      if (!role || !habitArea || !state) setValidationError('Please fill in every option above.')
      else if (challenge.trim().length < 3)
        setValidationError('Tell the coach what\'s getting in the way.')
      else if (safetyBlocked) setValidationError('Please remove personal information before submitting.')
      return
    }
    setValidationError(null)
    setPhase('loading')
    track('workflow_started', { workflow: 'habit', habit_area: habitArea!, state: state! })

    let i = 0
    setLoadingMessage(LOADING_MESSAGES[0])
    const interval = setInterval(() => {
      i = Math.min(i + 1, LOADING_MESSAGES.length - 1)
      setLoadingMessage(LOADING_MESSAGES[i])
    }, 1800)

    try {
      const apiRes = await fetch('/api/workflow/habit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, habitArea, state, challenge: challenge.trim() }),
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
      const envelope = (await apiRes.json()) as HabitResponse & {
        sessionId?: string | null
      }
      setSessionId(envelope.sessionId ?? null)
      const { sessionId: _ignored, ...pure } = envelope
      setResponse(pure as HabitResponse)
      setPhase('response')
      track('workflow_completed', { workflow: 'habit' })
    } catch (err) {
      clearInterval(interval)
      console.error('[habit] submit failed', err)
      setPhase('input')
      setValidationError('Could not reach the coach. Check your connection and try again.')
    }
  }

  const handleReset = () => {
    setPhase('input')
    setResponse(null)
    setSessionId(null)
    setValidationError(null)
    setChallenge('')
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

  if (phase === 'response' && response && habitArea && state) {
    return (
      <HabitResponseDisplay
        response={response}
        sessionId={sessionId}
        habitArea={habitArea}
        state={state}
        onReset={handleReset}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Role */}
      <section role="group" aria-labelledby="hab-role-label">
        <p id="hab-role-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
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

      {/* Habit area */}
      <section role="group" aria-labelledby="hab-area-label">
        <p id="hab-area-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Which habit do you want to work on?
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {(Object.keys(HABIT_AREA_LABELS) as HabitArea[]).map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={habitArea === a}
              onClick={() => setHabitArea(a)}
              className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                habitArea === a
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {HABIT_AREA_LABELS[a]}
            </button>
          ))}
        </div>
      </section>

      {/* Current state */}
      <section role="group" aria-labelledby="hab-state-label">
        <p id="hab-state-label" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          Where are you with this right now?
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(Object.keys(HABIT_STATE_LABELS) as HabitState[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={state === s}
              onClick={() => setStateValue(s)}
              className={`text-left px-3 py-2.5 rounded-lg border text-sm transition-colors ${
                state === s
                  ? 'border-brand-navy bg-brand-navy text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-brand-navy/40'
              }`}
            >
              {HABIT_STATE_LABELS[s]}
            </button>
          ))}
        </div>
      </section>

      {/* Challenge */}
      <section>
        <label htmlFor="challenge" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
          What&apos;s getting in the way? (your own words)
        </label>
        <textarea
          id="challenge"
          value={challenge}
          onChange={(e) => setChallenge(e.target.value)}
          rows={4}
          maxLength={1200}
          placeholder="I keep meaning to follow up with leads from last week but by the time I get a quiet moment it feels too late and I worry I'll seem desperate. End up doing nothing."
          className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent leading-relaxed"
        />
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-gray-400">No colleague names, no customer details.</p>
          <span className="text-xs text-gray-400 tabular-nums">{challenge.length}/1200</span>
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
        Get my coaching
      </button>
    </div>
  )
}
