'use client'

/**
 * Grimsby Sales Coach — PostHog analytics provider
 *
 * Client component that initialises PostHog once after first render.
 * Placed in the root layout so it covers every page.
 *
 * Privacy: no customer PII is sent. Only workflow category strings,
 * boolean flags, and anonymous session IDs are tracked.
 */

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { initPostHog, track } from '@/lib/posthog'

export default function PostHogProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  // Initialise once
  useEffect(() => {
    initPostHog()
  }, [])

  // Manual page view on route changes
  useEffect(() => {
    // Sanitise pathname — strip any dynamic IDs that might look like user data
    const safePath = pathname
      .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/[id]')
      .replace(/\/\d+/g, '/[id]')
    track('$pageview', { path: safePath })
  }, [pathname])

  return <>{children}</>
}
