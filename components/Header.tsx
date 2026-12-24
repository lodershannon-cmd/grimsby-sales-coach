'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import NotificationBell from './NotificationBell'

/**
 * Grimsby Sales Coach — top nav header
 *
 * Used on every page. Three small jobs:
 *   1. Show the product brand at the top-left, clickable home to the landing.
 *   2. Optional back button (used by /coach when a response is open).
 *   3. Right-side auth state — sign-in link if signed out, user email +
 *      sign-out button if signed in.
 *
 * Forbidden language rule: nothing says "AI", "chatbot", "model", etc.
 *
 * This is a client component so it can read the auth state via the browser
 * Supabase client without forcing every page that uses it to be async.
 */

interface HeaderProps {
  showBack?: boolean
  onBack?: () => void
  /** When set, renders a visible "back" link at the top-left of the header
   *  (sticky, always in view) — used by manager sub-pages so the way back is
   *  obvious on desktop, not buried at the bottom of the page. */
  backHref?: string
  backLabel?: string
}

export default function Header({ showBack = false, onBack, backHref, backLabel = 'Back' }: HeaderProps) {
  const [email, setEmail] = useState<string | null>(null)
  const [isManager, setIsManager] = useState(false)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    const supabase = createClient()

    async function loadAuth() {
      const { data } = await supabase.auth.getUser()
      const user = data.user ?? null
      setEmail(user?.email ?? null)

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()
        const role = (profile?.role as string | undefined) ?? 'staff'
        setIsManager(role === 'manager' || role === 'admin')
      } else {
        setIsManager(false)
      }
      setAuthReady(true)
    }

    loadAuth()

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email ?? null)
      if (!session?.user) setIsManager(false)
      else loadAuth()
    })

    return () => {
      sub.subscription.unsubscribe()
    }
  }, [])

  return (
    <header className="bg-brand-navy text-white sticky top-0 z-10 shadow-md">
      <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        {/* Left: brand + optional back */}
        <div className="flex items-center gap-3 min-w-0">
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-blue-300/40 rounded-md px-2.5 py-1 transition-colors flex-shrink-0"
              aria-label={`Back to ${backLabel}`}
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>{backLabel}</span>
            </Link>
          )}
          {showBack && onBack && (
            <button
              onClick={onBack}
              className="text-blue-200 hover:text-white transition-colors flex-shrink-0"
              aria-label="Go back"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </button>
          )}
          <Link href="/" className="block min-w-0 flex-shrink-0">
            <div className="font-extrabold text-lg sm:text-xl tracking-tight leading-none whitespace-nowrap">
              Grimsby <span className="text-brand-gold">Sales Coach</span>
            </div>
            <div className="hidden sm:block text-xs text-blue-200 leading-tight mt-0.5 truncate">
              Real live coaching for dealership staff
            </div>
          </Link>
        </div>

        {/* Right: auth state */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {!authReady ? (
            // Reserve space so the header doesn't jump when auth resolves
            <div className="text-xs text-blue-300 font-medium border border-blue-700 rounded px-2 py-0.5 opacity-0">
              loading
            </div>
          ) : email ? (
            <>
              <NotificationBell />
              <Link
                href="/process"
                className="text-xs text-blue-200 hover:text-white font-medium px-1.5 py-1"
                title="Sales process"
              >
                Process
              </Link>
              <Link
                href="/scripts"
                className="text-xs text-blue-200 hover:text-white font-medium px-1.5 py-1"
                title="Call scripts"
              >
                Scripts
              </Link>
              <Link
                href="/help"
                className="text-xs text-blue-200 hover:text-white font-medium px-1.5 py-1"
                title="Which system for what"
              >
                Help
              </Link>
              {isManager && (
                <Link
                  href="/manager"
                  className="text-xs text-white font-medium bg-brand-gold/20 hover:bg-brand-gold/30 border border-brand-gold/40 rounded px-2.5 py-1 transition-colors"
                  title="Manager dashboard"
                >
                  Manager
                </Link>
              )}
              <Link
                href="/profile"
                className="hidden sm:inline text-xs text-blue-200 hover:text-white truncate max-w-[160px] underline-offset-2 hover:underline"
                title={`Profile: ${email}`}
              >
                {email}
              </Link>
              <form action="/auth/sign-out" method="post">
                <button
                  type="submit"
                  className="text-xs text-blue-200 hover:text-white border border-blue-700 hover:border-blue-500 rounded px-2 py-0.5 transition-colors"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/sign-in"
              className="text-xs text-white font-medium bg-brand-gold/20 hover:bg-brand-gold/30 border border-brand-gold/40 rounded px-2.5 py-1 transition-colors"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
