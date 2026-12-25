'use client'

/**
 * Grimsby Sales Coach — OnboardingWizard
 *
 * One short screen for new signed-in users: first name and brand.
 *
 * Job title is NOT chosen here. The Dealer Principal sets each person's job
 * title (sales executive, sales manager, Transaction Manager) on the Team
 * access page, and the database applies it to the profile. That stops anyone
 * making themselves a manager. The dealership is always D. M. Keith Grimsby
 * and the app is English only.
 *
 * On completion POSTs to /api/onboard, then calls onComplete().
 */

import { useState } from 'react'
import { ChevronRight, AlertTriangle } from 'lucide-react'
import { track } from '@/lib/posthog'

const GRIMSBY_BRANDS = [
  'Skoda',
  'SEAT',
  'CUPRA',
  'SEAT and CUPRA',
  'Honda',
  'BYD',
  'Honda and BYD',
  'All brands',
]

interface Props {
  onComplete: () => void
}

export default function OnboardingWizard({ onComplete }: Props) {
  const [displayName, setDisplayName] = useState('')
  const [brand, setBrand] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ready = displayName.trim().length > 0 && brand.length > 0

  async function handleSubmit() {
    if (!ready) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: displayName.trim(),
          dealership_brand: brand,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(
          (data as { error?: string }).error ?? 'Could not save your details. Please try again.'
        )
      }
      track('onboarding_completed', { role: (data as { job_title?: string }).job_title ?? 'unknown' })
      onComplete()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <h2 className="text-xl font-bold text-brand-navy mb-1 leading-tight">About you</h2>
      <p className="text-sm text-gray-500 mb-5 leading-relaxed">
        Used to personalise your coaching at D. M. Keith Grimsby. Never shared with customers.
      </p>

      <div className="space-y-4">
        <div>
          <label htmlFor="display_name" className="block text-xs font-semibold text-gray-700 mb-1">
            Your first name{' '}
            <span className="text-gray-400 font-normal">(shown to your managers, not customers)</span>
          </label>
          <input
            id="display_name"
            type="text"
            autoFocus
            autoComplete="given-name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={60}
            placeholder="e.g. Sam"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-colors"
          />
        </div>

        <div>
          <label htmlFor="dealership_brand" className="block text-xs font-semibold text-gray-700 mb-1">
            Your brand <span className="text-red-500">*</span>
          </label>
          <select
            id="dealership_brand"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-brand-navy/30 focus:border-brand-navy transition-colors"
          >
            <option value="">Select your brand…</option>
            {GRIMSBY_BRANDS.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-gray-500 leading-relaxed">
          Your job title is set by your Dealer Principal. If it looks wrong, tell them.
        </p>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <button
        type="button"
        disabled={submitting || !ready}
        onClick={handleSubmit}
        className="mt-5 w-full bg-brand-navy text-white font-bold py-3.5 rounded-xl text-sm hover:bg-brand-navy-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
      >
        {submitting ? 'Setting up…' : 'Finish setup'}
        {!submitting && <ChevronRight className="w-4 h-4" />}
      </button>
    </div>
  )
}
