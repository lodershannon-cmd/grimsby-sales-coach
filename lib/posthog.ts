/**
 * Grimsby Sales Coach — PostHog analytics client
 *
 * Privacy rules:
 *   - No customer names, phone numbers, emails, IDs, VINs, registrations,
 *     or any other PII must ever be passed as event properties.
 *   - Only anonymised workflow category strings and boolean flags are sent.
 *   - When NEXT_PUBLIC_POSTHOG_KEY is not set, every function is a no-op.
 *   - PostHog person profiles are disabled (capture_pageview false on server,
 *     person_profiles: 'never' on client) so no cross-session profiles are built.
 *
 * How to use:
 *   import { track } from '@/lib/posthog'
 *   track('workflow_started', { workflow: 'follow_up' })
 */

import posthog from 'posthog-js'

let initialised = false

export function initPostHog() {
  if (typeof window === 'undefined') return
  if (initialised) return
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://eu.i.posthog.com'
  if (!key) return // no-op in dev / when not configured

  posthog.init(key, {
    api_host: host,
    capture_pageview: false,  // manual page views only
    capture_pageleave: false,
    autocapture: false,       // only explicit track() calls — avoids accidental PII
    person_profiles: 'never', // no cross-session profiling
    sanitize_properties(properties) {
      // Belt-and-suspenders: strip any property that looks like PII
      const safe: Record<string, unknown> = {}
      for (const [k, v] of Object.entries(properties)) {
        if (typeof v === 'string' && (
          /\b\d{13,}\b/.test(v) ||              // long ID / account numbers
          /[a-zA-Z0-9._%+-]+@/.test(v) ||       // email
          /(?:\+44\s?|\b0)(?:\d[\s-]?){9,10}\b/.test(v) || // UK phone
          /\b[A-Z]{2}\d{2}\s?[A-Z]{3}\b/i.test(v)     // UK registration
        )) {
          safe[k] = '[REDACTED]'
        } else {
          safe[k] = v
        }
      }
      return safe
    },
  })
  initialised = true
}

/**
 * Track an event. No-op when PostHog is not initialised.
 * Keep property values to enum strings and booleans — no free text from user input.
 */
export function track(event: string, properties?: Record<string, string | boolean | number>) {
  if (typeof window === 'undefined') return
  if (!initialised) return
  posthog.capture(event, properties)
}

/**
 * Identify the signed-in user with an opaque ID only.
 * Never pass email or display name.
 */
export function identify(userId: string, role: string) {
  if (typeof window === 'undefined') return
  if (!initialised) return
  posthog.identify(userId, { role }) // role is 'staff' | 'manager' | 'admin' — not PII
}

export function reset() {
  if (typeof window === 'undefined') return
  if (!initialised) return
  posthog.reset()
}
