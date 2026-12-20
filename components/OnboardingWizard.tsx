'use client'

/**
 * Grimsby Sales Coach — OnboardingWizard
 *
 * A 4-step onboarding wizard for new signed-in users. Target: under 60 seconds.
 *
 * Step 1 — Role (tappable cards)
 * Step 2 — Name + dealership details
 * Step 3 — Language preference (English)
 * Step 4 — Manager rules (managers and dealer principals only, optional)
 *
 * On completion POSTs to /api/onboard, then calls onComplete() which the
 * parent uses to redirect to /home.
 *
 * Design rules:
 *   - No "AI", "chatbot", "model", "prompt"
 *   - Red only for form errors
 *   - Blue for informational banners
 *   - Tap targets ≥ 44px
 *   - Mobile-first, max-w-md
 */

import { useState } from 'react'
import {
  Users,
  TrendingUp,
  Car,
  ChevronRight,
  Globe,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react'
import { track } from '@/lib/posthog'

type JobTitle = 'sales_executive' | 'sales_manager' | 'dealer_principal'

interface Step1Data {
  job_title: JobTitle | null
}

interface Step2Data {
  display_name: string
  dealership_name: string
  dealership_brand: string
  dealership_city: string
}

interface Step3Data {
  preferred_language: 'en' | 'zu' | 'xh'
}

interface Step4Data {
  manager_rules: string
}

const SA_BRANDS = [
  'Skoda',
  'SEAT',
  'CUPRA',
  'Honda',
  'BYD',
  'Other',
]

const ROLE_CARDS: {
  job_title: JobTitle
  label: string
  description: string
  icon: React.ElementType
}[] = [
  {
    job_title: 'sales_executive',
    label: 'Sales Executive',
    description: 'I work with customers on the showroom floor.',
    icon: Car,
  },
  {
    job_title: 'sales_manager',
    label: 'Sales Manager',
    description: 'I manage a sales team and review their work.',
    icon: TrendingUp,
  },
  {
    job_title: 'dealer_principal',
    label: 'Dealer Principal',
    description: 'I run the dealership or oversee operations.',
    icon: Users,
  },
]

const TOTAL_STEPS = (jobTitle: JobTitle | null) =>
  jobTitle === 'sales_executive' ? 3 : 4

interface Props {
  onComplete: () => void
}

export default function OnboardingWizard({ onComplete }: Props) {
  const [step, setStep] = useState(1)
  const [step1, setStep1] = useState<Step1Data>({ job_title: null })
  const [step2, setStep2] = useState<Step2Data>({
    display_name: '',
    dealership_name: '',
    dealership_brand: '',
    dealership_city: '',
  })
  const [step3, setStep3] = useState<Step3Data>({ preferred_language: 'en' })
  const [step4, setStep4] = useState<Step4Data>({ manager_rules: '' })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isManager =
    step1.job_title === 'sales_manager' ||
    step1.job_title === 'dealer_principal'

  const totalSteps = TOTAL_STEPS(step1.job_title)

  // ── Navigation ──────────────────────────────────────────────────────────────

  function advanceFromStep1() {
    if (!step1.job_title) return
    setStep(2)
  }

  function advanceFromStep2() {
    if (!step2.display_name.trim() || !step2.dealership_name.trim()) return
    setStep(3)
  }

  function advanceFromStep3() {
    if (isManager) {
      setStep(4)
    } else {
      void handleSubmit()
    }
  }

  async function handleSubmit() {
    setSubmitting(true)
    setError(null)

    try {
      const res = await fetch('/api/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: step2.display_name.trim(),
          job_title: step1.job_title,
          dealership_name: step2.dealership_name.trim(),
          dealership_brand: step2.dealership_brand.trim() || null,
          dealership_city: step2.dealership_city.trim() || null,
          preferred_language: step3.preferred_language,
          manager_rules: step4.manager_rules.trim() || null,
        }),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        throw new Error(
          (data as { error?: string }).error ??
            'Could not save your details. Please try again.'
        )
      }

      track('onboarding_completed', { role: step1.job_title ?? 'unknown' })
      onComplete()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // ── Progress bar ─────────────────────────────────────────────────────────────

  const progress = Math.round((step / totalSteps) * 100)

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Step {step} of {totalSteps}
          </p>
          <p className="text-xs text-gray-400">{progress}%</p>
        </div>
        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-navy rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* ── Step 1 — Role ──────────────────────────────────────────────────── */}
      {step === 1 && (
        <div>
          <h2 className="text-xl font-bold text-brand-navy mb-1 leading-tight">
            What is your role at the dealership?
          </h2>
          <p className="text-sm text-gray-500 mb-5 leading-relaxed">
            Grimsby Sales Coach adjusts its guidance to suit your role.
          </p>

          <div className="space-y-3">
            {ROLE_CARDS.map(({ job_title, label, description, icon: Icon }) => {
              const selected = step1.job_title === job_title
              return (
                <button
                  key={job_title}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setStep1({ job_title })}
                  className={`w-full text-left rounded-xl border-2 p-4 transition-all focus:outline-none focus:ring-2 focus:ring-brand-navy/40 ${
                    selected
                      ? 'border-brand-navy bg-brand-navy/5'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`rounded-lg p-2 ${
                        selected ? 'bg-brand-navy text-white' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`font-bold text-sm ${
                          selected ? 'text-brand-navy' : 'text-gray-900'
                        }`}
                      >
                        {label}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        {description}
                      </p>
                    </div>
                    {selected && (
                      <CheckCircle2 className="w-5 h-5 text-brand-navy flex-shrink-0" />
                    )}
                  </div>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            disabled={!step1.job_title}
            onClick={advanceFromStep1}
            className="mt-5 w-full bg-brand-navy text-white font-bold py-3.5 rounded-xl text-sm hover:bg-brand-navy-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            Continue
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Step 2 — Dealership details ────────────────────────────────────── */}
      {step === 2 && (
        <div>
          <h2 className="text-xl font-bold text-brand-navy mb-1 leading-tight">
            Tell us about your dealership
          </h2>
          <p className="text-sm text-gray-500 mb-5 leading-relaxed">
            Used to personalise your coaching. Never shared with customers.
          </p>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="display_name"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                Your first name <span className="text-gray-400 font-normal">(shown to your manager, not customers)</span>
              </label>
              <input
                id="display_name"
                type="text"
                autoFocus
                autoComplete="given-name"
                value={step2.display_name}
                onChange={(e) =>
                  setStep2((s) => ({ ...s, display_name: e.target.value }))
                }
                maxLength={60}
                placeholder="e.g. Sipho"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="dealership_name"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                Dealership name <span className="text-red-500">*</span>
              </label>
              <input
                id="dealership_name"
                type="text"
                value={step2.dealership_name}
                onChange={(e) =>
                  setStep2((s) => ({ ...s, dealership_name: e.target.value }))
                }
                maxLength={120}
                placeholder="e.g. D. M. Keith Skoda Grimsby"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="dealership_brand"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                Brand <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <select
                id="dealership_brand"
                value={step2.dealership_brand}
                onChange={(e) =>
                  setStep2((s) => ({ ...s, dealership_brand: e.target.value }))
                }
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-colors"
              >
                <option value="">Select brand…</option>
                {SA_BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="dealership_city"
                className="block text-xs font-semibold text-gray-700 mb-1"
              >
                City / Location <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <input
                id="dealership_city"
                type="text"
                value={step2.dealership_city}
                onChange={(e) =>
                  setStep2((s) => ({ ...s, dealership_city: e.target.value }))
                }
                maxLength={60}
                placeholder="e.g. Grimsby"
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-colors"
              />
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex-1 border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl text-sm hover:bg-gray-50 transition-colors"
            >
              Back
            </button>
            <button
              type="button"
              disabled={
                !step2.display_name.trim() || !step2.dealership_name.trim()
              }
              onClick={advanceFromStep2}
              className="flex-[2] bg-brand-navy text-white font-bold py-3 rounded-xl text-sm hover:bg-brand-navy-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              Continue
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3 — Language ──────────────────────────────────────────────── */}
      {step === 3 && (
        <div>
          <h2 className="text-xl font-bold text-brand-navy mb-1 leading-tight">
            Preferred language
          </h2>
          <p className="text-sm text-gray-500 mb-5 leading-relaxed">
            Coaching guidance will be delivered in your preferred language where
            available.
          </p>

          <div className="space-y-3">
            {/* English — active */}
            <button
              type="button"
              aria-pressed={step3.preferred_language === 'en'}
              onClick={() =>
                setStep3({ preferred_language: 'en' })
              }
              className={`w-full text-left rounded-xl border-2 p-4 transition-all focus:outline-none focus:ring-2 focus:ring-brand-navy/40 ${
                step3.preferred_language === 'en'
                  ? 'border-brand-navy bg-brand-navy/5'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`rounded-lg p-2 ${
                    step3.preferred_language === 'en'
                      ? 'bg-brand-navy text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  <Globe className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p
                    className={`font-bold text-sm ${
                      step3.preferred_language === 'en'
                        ? 'text-brand-navy'
                        : 'text-gray-900'
                    }`}
                  >
                    English
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Full coaching in English — available now.
                  </p>
                </div>
                {step3.preferred_language === 'en' && (
                  <CheckCircle2 className="w-5 h-5 text-brand-navy flex-shrink-0" />
                )}
              </div>
            </button>

          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="flex-1 border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl text-sm hover:bg-gray-50 transition-colors"
            >
              Back
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={advanceFromStep3}
              className="flex-[2] bg-brand-navy text-white font-bold py-3 rounded-xl text-sm hover:bg-brand-navy-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {submitting
                ? 'Setting up…'
                : isManager
                ? 'Continue'
                : 'Finish setup'}
              {!submitting && <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {/* ── Step 4 — Manager rules (managers / DPs only) ───────────────────── */}
      {step === 4 && isManager && (
        <div>
          <h2 className="text-xl font-bold text-brand-navy mb-1 leading-tight">
            Your dealership rules
          </h2>
          <p className="text-sm text-gray-500 mb-2 leading-relaxed">
            Optional. Tell Grimsby Sales Coach which situations your staff must always
            bring to you first. This is used to personalise the coaching for
            your team.
          </p>
          <p className="text-xs text-gray-400 mb-5 leading-relaxed">
            You can update this at any time from your manager settings.
          </p>

          <div>
            <label
              htmlFor="manager_rules"
              className="block text-xs font-semibold text-gray-700 mb-1"
            >
              Escalation rules <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="manager_rules"
              value={step4.manager_rules}
              onChange={(e) =>
                setStep4({ manager_rules: e.target.value })
              }
              maxLength={1000}
              rows={5}
              placeholder={`Example:\n• Any customer complaint must come to me before any response\n• No delivery promises without my sign-off\n• Finance objections must always involve Transaction Manager\n• Discount requests above 2% need my approval`}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-colors resize-none leading-relaxed"
            />
            <p className="text-[10px] text-gray-400 mt-1 text-right">
              {step4.manager_rules.length}/1000
            </p>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="flex-1 border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl text-sm hover:bg-gray-50 transition-colors"
            >
              Back
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmit()}
              className="flex-[2] bg-brand-navy text-white font-bold py-3 rounded-xl text-sm hover:bg-brand-navy-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Setting up your account…' : 'Finish setup'}
            </button>
          </div>

          {!submitting && (
            <button
              type="button"
              onClick={() => {
                setStep4({ manager_rules: '' })
                void handleSubmit()
              }}
              className="mt-3 w-full text-xs text-gray-400 hover:text-gray-600 underline transition-colors py-1"
            >
              Skip for now — I'll add rules later
            </button>
          )}
        </div>
      )}
    </div>
  )
}
