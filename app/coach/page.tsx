'use client'

import { useState, useCallback, useRef, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Header from '@/components/Header'
import RoleSelector from '@/components/RoleSelector'
import CategorySelector from '@/components/CategorySelector'
import ScenarioInput from '@/components/ScenarioInput'
import ScenarioCards from '@/components/ScenarioCards'
import CoachResponseDisplay from '@/components/CoachResponse'
import SafetyWarning from '@/components/SafetyWarning'
import HistoryList from '@/components/HistoryList'
import {
  UserRole,
  SituationCategory,
  CoachResponse,
  Scenario,
  HistoryEntry,
  CATEGORY_LABELS,
  ROLE_LABELS,
} from '@/lib/types'

// Valid category values used to validate ?category= URL param from /home cards.
const VALID_CATEGORIES = Object.keys(CATEGORY_LABELS) as SituationCategory[]
function isValidCategory(value: string | null): value is SituationCategory {
  return value !== null && (VALID_CATEGORIES as string[]).includes(value)
}

type Phase = 'input' | 'loading' | 'response'

// Six stages that move forward one-way over ~15 seconds.
// Does NOT cycle — the last message holds until the AI response arrives.
// Pacing matches typical gpt-4o-mini latency for a 9-part JSON response.
const LOADING_MESSAGES = [
  'Reading the situation…',
  'Checking the dealership context…',
  "Working through what's probably happening…",
  'Building the suggested wording…',
  'Adding the manager-approval guidance…',
  'Finalising the 9-part response…',
]

// Wrap the inner component (which calls useSearchParams) in <Suspense>
// at the page boundary. Next.js 14 requires this so the static prerender
// can bail out cleanly without failing the build.
export default function CoachPage() {
  return (
    <Suspense fallback={null}>
      <CoachPageInner />
    </Suspense>
  )
}

function CoachPageInner() {
  const searchParams = useSearchParams()

  // Preselect category from the URL ?category=... query param when arriving
  // from a /home quick-action card. Invalid or missing values are ignored.
  const initialCategoryParam = searchParams?.get('category') ?? null
  const initialCategory: SituationCategory | null = isValidCategory(initialCategoryParam)
    ? initialCategoryParam
    : null

  const [phase, setPhase] = useState<Phase>('input')
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null)
  const [selectedCategory, setSelectedCategory] =
    useState<SituationCategory | null>(initialCategory)
  const [scenarioText, setScenarioText] = useState('')
  const [safetyBlocked, setSafetyBlocked] = useState(false)
  const [coachResponse, setCoachResponse] = useState<CoachResponse | null>(null)
  // sessionId returned by /api/coach when the session was persisted for a
  // signed-in user. Passed down to CoachResponse so "Save reply" can link
  // a saved reply back to its originating session.
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0])
  const [validationError, setValidationError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])

  const responseTopRef = useRef<HTMLDivElement>(null)
  const loadingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Advance loading messages one-way (no cycling) — holds on the last
  // message until the AI response arrives. ~2.5s per stage, ~15s total.
  useEffect(() => {
    if (phase === 'loading') {
      let index = 0
      setLoadingMessage(LOADING_MESSAGES[0])
      loadingIntervalRef.current = setInterval(() => {
        index = Math.min(index + 1, LOADING_MESSAGES.length - 1)
        setLoadingMessage(LOADING_MESSAGES[index])
      }, 2500)
    } else {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current)
      }
    }
    return () => {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current)
      }
    }
  }, [phase])

  // Scroll to top of response when it appears
  useEffect(() => {
    if (phase === 'response' && responseTopRef.current) {
      responseTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [phase])

  const handleSafetyBlock = useCallback((blocked: boolean) => {
    setSafetyBlocked(blocked)
  }, [])

  const handleScenarioSelect = useCallback((scenario: Scenario) => {
    setScenarioText(scenario.description)
    setSelectedCategory(scenario.category)
    if (scenario.suggestedRole) {
      setSelectedRole(scenario.suggestedRole)
    }
    setValidationError(null)
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleSubmit = async () => {
    // Validate
    if (!selectedRole) {
      setValidationError('Please select your role before continuing.')
      return
    }
    if (!selectedCategory) {
      setValidationError('Please select the situation type.')
      return
    }
    if (scenarioText.trim().length < 20) {
      setValidationError('Please describe the situation in a bit more detail (at least 20 characters).')
      return
    }
    if (safetyBlocked) {
      setValidationError('Please remove any personal data from your description before continuing.')
      return
    }

    setValidationError(null)
    setPhase('loading')

    const trimmedScenario = scenarioText.trim()

    let response: CoachResponse
    try {
      const apiResponse = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          category: selectedCategory,
          scenario: trimmedScenario,
        }),
      })

      if (!apiResponse.ok) {
        let message =
          'The coach is unavailable right now. Please try again in a moment.'
        let code: string | null = null
        try {
          const errBody = await apiResponse.json()
          if (errBody && typeof errBody.error === 'string') {
            message = errBody.error
          }
          if (errBody && typeof errBody.code === 'string') {
            code = errBody.code
          }
        } catch {
          // keep fallback message
        }
        setPhase('input')
        // Trial expired — redirect to /home so the TrialExpiredScreen takes over.
        if (code === 'TRIAL_EXPIRED') {
          window.location.href = '/home'
          return
        }
        setValidationError(message)
        return
      }

      const envelope = (await apiResponse.json()) as CoachResponse & {
        sessionId?: string | null
      }
      setSessionId(envelope.sessionId ?? null)
      // Strip sessionId before keeping the pure CoachResponse for history.
      const { sessionId: _ignored, ...rest } = envelope
      response = rest as CoachResponse
    } catch (err) {
      console.error('[coach] /api/coach call failed', err)
      setPhase('input')
      setValidationError(
        'Could not reach the coach. Check your connection and try again.'
      )
      return
    }

    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      role: selectedRole,
      category: selectedCategory,
      scenarioText: trimmedScenario,
      response,
      createdAt: Date.now(),
    }
    setHistory((prev) => [entry, ...prev].slice(0, 10))

    setCoachResponse(response)
    setPhase('response')
  }

  const handleReset = () => {
    setPhase('input')
    setCoachResponse(null)
    setSessionId(null)
    setScenarioText('')
    setSelectedCategory(null)
    setValidationError(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleHistorySelect = useCallback((entry: HistoryEntry) => {
    setSelectedRole(entry.role)
    setSelectedCategory(entry.category)
    setScenarioText(entry.scenarioText)
    setCoachResponse(entry.response)
    setValidationError(null)
    setPhase('response')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const handleJumpToScenarioInput = useCallback(() => {
    const el = document.getElementById('scenario-input') as
      | HTMLTextAreaElement
      | null
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    // Wait for the smooth scroll to settle before focusing,
    // so mobile keyboards don't fight the scroll animation
    setTimeout(() => el.focus(), 350)
  }, [])

  const isReadyToSubmit =
    !!selectedRole &&
    !!selectedCategory &&
    scenarioText.trim().length >= 20 &&
    !safetyBlocked

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header
        backHref="/home"
        backLabel="Home"
        showBack={phase === 'response'}
        onBack={handleReset}
      />

      <main className="max-w-2xl mx-auto px-4 py-5">
        {/* ─── INPUT PHASE ─── */}
        {phase === 'input' && (
          <div className="space-y-6">
            {/* Quick-start scenarios */}
            <ScenarioCards onSelect={handleScenarioSelect} />

            {/* Divider — clickable jump to the scenario textarea */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200" />
              <button
                type="button"
                onClick={handleJumpToScenarioInput}
                className="inline-flex items-center gap-2 rounded-full bg-orange-500 text-white px-5 py-3 text-sm font-bold uppercase tracking-wide shadow-md hover:bg-orange-600 transition-colors"
              >
                Or describe your own situation
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            {/* Form card */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-5">
              {/* Role */}
              <RoleSelector
                selected={selectedRole}
                onChange={setSelectedRole}
              />

              {/* Category */}
              <CategorySelector
                selected={selectedCategory}
                onChange={setSelectedCategory}
              />

              {/* Scenario text */}
              <ScenarioInput
                value={scenarioText}
                onChange={setScenarioText}
                onSafetyBlock={handleSafetyBlock}
              />

              {/* Validation error */}
              {validationError && (
                <SafetyWarning
                  message={validationError}
                  variant="advisory"
                  onDismiss={() => setValidationError(null)}
                />
              )}

              {/* Submit */}
              <button
                onClick={handleSubmit}
                disabled={!isReadyToSubmit}
                className={`w-full rounded-xl font-bold py-4 text-base transition-all ${
                  isReadyToSubmit
                    ? 'bg-brand-navy text-white hover:bg-brand-navy-dark shadow-md active:scale-98'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                Get coaching guidance
              </button>

              {!isReadyToSubmit && (
                <p className="text-center text-xs text-gray-400 -mt-2">
                  {!selectedRole
                    ? 'Select your role to continue'
                    : !selectedCategory
                      ? 'Select the situation type to continue'
                      : scenarioText.trim().length < 20
                        ? 'Add more detail to your situation description'
                        : safetyBlocked
                          ? 'Remove personal data from your description'
                          : ''}
                </p>
              )}
            </div>

            {/* Recent in this session */}
            <HistoryList history={history} onSelect={handleHistorySelect} />

            {/* Disclaimer */}
            <p className="text-center text-xs text-gray-400 pb-4">
              Grimsby Sales Coach is a coaching aid, not a management replacement.
              Always involve your manager for commercial, legal, finance or policy decisions.
            </p>
          </div>
        )}

        {/* ─── LOADING PHASE ─── */}
        {phase === 'loading' && (
          <div className="flex flex-col items-center justify-center py-20 space-y-6">
            {/* Spinner */}
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-gray-200" />
              <div className="absolute inset-0 rounded-full border-4 border-brand-navy border-t-transparent animate-spin" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-brand-navy font-semibold text-base">
                {loadingMessage}
              </p>
              <p className="text-gray-400 text-sm">
                Takes 5 to 15 seconds — thanks for your patience.
              </p>
            </div>
            {/* Role + category reminder */}
            {selectedRole && selectedCategory && (
              <div className="flex gap-2 text-xs text-gray-500">
                <span className="bg-white border border-gray-200 rounded-full px-3 py-1">
                  {ROLE_LABELS[selectedRole]}
                </span>
                <span className="bg-white border border-gray-200 rounded-full px-3 py-1">
                  {CATEGORY_LABELS[selectedCategory]}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ─── RESPONSE PHASE ─── */}
        {phase === 'response' && coachResponse && (
          <div>
            <div ref={responseTopRef} />

            {/* Context bar */}
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              {selectedRole && (
                <span className="text-xs bg-brand-navy text-white rounded-full px-3 py-1 font-medium">
                  {ROLE_LABELS[selectedRole]}
                </span>
              )}
              {selectedCategory && (
                <span className="text-xs bg-blue-100 text-blue-700 rounded-full px-3 py-1 font-medium">
                  {CATEGORY_LABELS[selectedCategory]}
                </span>
              )}
              <span className="text-xs text-gray-400 ml-auto">
                Coaching guidance
              </span>
            </div>

            {/* Scenario recap */}
            <div className="bg-white border border-gray-200 rounded-xl px-4 py-3 mb-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                Your situation
              </p>
              <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">
                {scenarioText}
              </p>
            </div>

            <CoachResponseDisplay
              response={coachResponse}
              role={selectedRole}
              category={selectedCategory}
              sessionId={sessionId}
              onReset={handleReset}
            />
          </div>
        )}
      </main>
    </div>
  )
}
