'use client'

/**
 * Grimsby Sales Coach — Role-specific welcome guide
 *
 * Shown once on the home screen after onboarding completes.
 * Dismissed with one tap. Dismissal stored in localStorage so it
 * never shows again on the same device. Simple, not overcomplicated.
 *
 * Three role variants: staff | manager | admin (dealer principal)
 */

import { useState, useEffect } from 'react'
import { X, CheckCircle } from 'lucide-react'

type Role = 'staff' | 'manager' | 'admin'

const STORAGE_KEY = 'grimsby_welcome_dismissed_v1'

// ─── Role-specific content ────────────────────────────────────────────────────

const GUIDE_CONTENT: Record<
  Role,
  { title: string; intro: string; steps: string[] }
> = {
  staff: {
    title: "Here's how to use Grimsby Sales Coach",
    intro:
      'Tap a quick action and describe the situation you are dealing with. Get practical wording in seconds.',
    steps: [
      'Pick the quick action that matches your situation — objection, follow-up, complaint, practice, and more.',
      'Describe the situation without customer names, phone numbers, or personal details. Keep it anonymous.',
      'If you see a "Check with your manager" message — stop and check before sending or promising anything.',
      'Your manager\'s approved wording appears below the quick actions — copy it when it fits your situation.',
    ],
  },
  manager: {
    title: 'Your manager tools — quick guide',
    intro:
      'You can see your team\'s activity, review flagged sessions, and set approved wording for your dealership.',
    steps: [
      'The Approval queue shows sessions your team flagged — open each one and approve, request a rewrite, or decline.',
      'Add Approved templates your team can copy for follow-ups, objections, part-exchanges, and complaints.',
      'Add Dealership rules to shape how coaching works — e.g. "We do not match competitor prices on the floor."',
      'Team sessions and Themes show what your staff are working on — anonymised, no customer details.',
    ],
  },
  admin: {
    title: 'Your dealership overview — quick guide',
    intro:
      'As dealer principal you have access to the full manager view and the 30-day dealership summary.',
    steps: [
      'Manager dashboard shows flagged sessions and your team\'s usage in the last 7 days.',
      'Dealership overview shows 30-day aggregate patterns — what topics, what objections, how active.',
      'No customer names, National Insurance numbers, or personal information is stored or displayed anywhere.',
      'Use Approved templates and Dealership rules to keep your team consistent and safe.',
    ],
  },
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function WelcomeGuide({ role }: { role: Role }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      const dismissed = localStorage.getItem(STORAGE_KEY)
      if (!dismissed) setVisible(true)
    } catch {
      // localStorage unavailable — don't show
    }
  }, [])

  function dismiss() {
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch { /* ignore */ }
    setVisible(false)
  }

  if (!visible) return null

  const content = GUIDE_CONTENT[role] ?? GUIDE_CONTENT.staff

  return (
    <section
      className="mt-5 rounded-xl border border-brand-navy/20 bg-white shadow-sm overflow-hidden"
      aria-label="Getting started guide"
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-brand-navy">
        <p className="text-sm font-bold text-white">{content.title}</p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss guide"
          className="text-blue-200 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="px-4 py-4">
        <p className="text-sm text-gray-700 leading-relaxed mb-3">
          {content.intro}
        </p>

        <ol className="space-y-2">
          {content.steps.map((step, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-brand-navy flex-shrink-0 mt-0.5" />
              <p className="text-sm text-gray-700 leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>

        <button
          type="button"
          onClick={dismiss}
          className="mt-4 w-full rounded-lg bg-brand-navy text-white font-semibold py-2.5 text-sm hover:bg-brand-navy-dark transition-colors"
        >
          Got it — let&apos;s go
        </button>
      </div>
    </section>
  )
}
