'use client'

/**
 * Grimsby Sales Coach — Sign-in page
 * Supports both passwordless OTP and password sign-in.
 */

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

type SignInState =
  | 'idle'
  | 'sending'
  | 'awaitingCode'
  | 'verifying'

type SignInMethod = 'otp' | 'password'

const ERROR_MESSAGES: Record<string, string> = {
  missing_code:
    'That sign-in link is incomplete. Request a fresh email below or enter the code from a recent email.',
  not_allowed:
    'This email is not switched on for the Grimsby Sales Coach. Speak to your Dealer Principal.',
  callback_failed:
    'That sign-in link did not work — it may have expired or already been used. Request a new email below, or enter the code from a recent email.',
}

export default function SignInPage({
  searchParams,
}: {
  searchParams: { error?: string; next?: string }
}) {
  const router = useRouter()
  const [method, setMethod] = useState<SignInMethod>('otp')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [state, setState] = useState<SignInState>('idle')
  const [errorMsg, setErrorMsg] = useState<string | null>(
    searchParams.error ? ERROR_MESSAGES[searchParams.error] ?? null : null
  )

  const next =
    searchParams.next && searchParams.next.startsWith('/')
      ? searchParams.next
      : '/home'

  const [isDev, setIsDev] = useState(false)
  useEffect(() => {
    setIsDev(window.location.hostname === 'localhost')
  }, [])

  async function handleDevSignIn() {
    setState('sending')
    setErrorMsg(null)
    try {
      const res = await fetch('/api/dev-signin', { method: 'POST' })
      const { redirectTo, error: apiErr } = await res.json()
      if (apiErr || !redirectTo) {
        setErrorMsg(apiErr ?? 'Dev sign-in failed.')
        setState('idle')
        return
      }
      // Session cookies have been set server-side — just navigate to /home
      window.location.href = redirectTo
    } catch {
      setErrorMsg('Dev sign-in failed — check the console.')
      setState('idle')
    }
  }

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault()
    if (!email.includes('@')) {
      setErrorMsg('Please enter a valid email address.')
      return
    }

    setState('sending')
    setErrorMsg(null)

    const supabase = createClient()

    // Only people the Dealer Principal has switched on get a sign-in email.
    // Checking first means nobody else uses up the email allowance.
    const { data: allowed, error: checkError } = await supabase.rpc('can_sign_in', {
      p_email: email.trim(),
    })
    if (checkError || allowed !== true) {
      setErrorMsg(
        checkError
          ? 'Could not check your access just now. Please try again in a minute.'
          : 'This email is not switched on for the Grimsby Sales Coach. Speak to your Dealer Principal.'
      )
      setState('idle')
      return
    }

    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: redirectTo,
      },
    })

    if (error) {
      const isRateLimit =
        /rate limit|security purposes|too many/i.test(error.message) ||
        error.status === 429
      const friendly = isRateLimit
        ? 'Too many sign-in emails have been sent in the last hour. If you have set a password, use the Password tab. Otherwise try again later.'
        : `Could not send sign-in email: ${error.message}`
      setErrorMsg(friendly)
      setState('idle')
      return
    }

    setState('awaitingCode')
  }

  async function handlePasswordSignIn(e: React.FormEvent) {
    e.preventDefault()
    if (!email.includes('@') || password.length < 6) {
      setErrorMsg('Please enter your email and password.')
      return
    }
    setState('verifying')
    setErrorMsg(null)
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      setErrorMsg(`Sign-in failed: ${error.message}`)
      setState('idle')
      return
    }
    router.push(next)
    router.refresh()
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault()
    const cleaned = code.replace(/\D/g, '').trim()
    if (cleaned.length < 4) {
      setErrorMsg('Please enter the full sign-in code from your email.')
      return
    }

    setState('verifying')
    setErrorMsg(null)

    const supabase = createClient()
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: cleaned,
      type: 'email',
    })

    if (error) {
      const isExpired = /expired|invalid/i.test(error.message)
      const friendly = isExpired
        ? 'That code did not work — it may be expired or mistyped. Codes are valid for one hour. Request a fresh email below.'
        : `Could not verify code: ${error.message}`
      setErrorMsg(friendly)
      setState('awaitingCode')
      return
    }

    router.push(next)
    router.refresh()
  }

  function resetToEmail() {
    setState('idle')
    setEmail('')
    setCode('')
    setErrorMsg(null)
  }

  return (
    <div className="min-h-screen bg-brand-cream flex flex-col">
      {/* Nav */}
      <nav className="bg-brand-navy text-white">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="block">
            <div className="font-bold text-base tracking-tight leading-tight">
              Grimsby Sales Coach
            </div>
            <div className="text-xs text-blue-200 leading-tight">
              Real live coaching for dealership staff
            </div>
          </Link>
          <Link
            href="/"
            className="text-xs text-blue-200 hover:text-white transition-colors"
          >
            Back
          </Link>
        </div>
      </nav>

      {/* Form */}
      <main className="flex-1 flex items-start justify-center px-4 pt-10 pb-16">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-bold text-brand-navy mb-2">Sign in</h1>
          <p className="text-gray-600 text-sm leading-relaxed mb-6">
            {state === 'awaitingCode' || state === 'verifying'
              ? 'Enter every digit from the sign-in code we just emailed you.'
              : 'Enter your email and we will send you a one-time sign-in code. No password needed.'}
          </p>

          {/* Dev-only one-click sign-in — never shows in production */}
          {isDev && state === 'idle' && (
            <div className="mb-5 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 p-4">
              <p className="text-xs font-bold text-amber-800 mb-2">🛠 Dev mode — localhost only</p>
              <button
                type="button"
                onClick={handleDevSignIn}
                className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 rounded-xl text-sm transition-colors"
              >
                Sign in instantly (lodershannon@gmail.com)
              </button>
            </div>
          )}

          {/* Method toggle */}
          {state === 'idle' && (
            <div className="flex gap-2 mb-6 bg-gray-100 rounded-xl p-1">
              <button
                type="button"
                onClick={() => { setMethod('otp'); setErrorMsg(null) }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  method === 'otp'
                    ? 'bg-white text-brand-navy shadow-sm'
                    : 'text-gray-500 hover:text-brand-navy'
                }`}
              >
                Email code
              </button>
              <button
                type="button"
                onClick={() => { setMethod('password'); setErrorMsg(null) }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-colors ${
                  method === 'password'
                    ? 'bg-white text-brand-navy shadow-sm'
                    : 'text-gray-500 hover:text-brand-navy'
                }`}
              >
                Password
              </button>
            </div>
          )}

          {state === 'awaitingCode' || state === 'verifying' ? (
            <div className="space-y-4">
              <div className="bg-white border border-green-200 rounded-xl p-4 shadow-sm">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                  <div>
                    <p className="font-semibold text-brand-navy text-sm mb-1">
                      Email sent to{' '}
                      <span className="font-semibold">{email}</span>
                    </p>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      Open the email and type the sign-in code below. The code
                      may be 6 or 8 digits — type every digit you see.
                      Cannot see it? Check your{' '}
                      <span className="font-semibold">spam or junk</span>{' '}
                      folder — first-time emails sometimes land there
                      (especially on iCloud).
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleVerifyCode} className="space-y-4">
                <div>
                  <label
                    htmlFor="code"
                    className="block text-sm font-medium text-gray-700 mb-1.5"
                  >
                    Sign-in code
                  </label>
                  <input
                    id="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]*"
                    maxLength={10}
                    required
                    autoFocus
                    value={code}
                    onChange={(e) =>
                      setCode(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    disabled={state === 'verifying'}
                    placeholder="Enter all digits"
                    className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-2xl tracking-widest font-mono text-center focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent disabled:bg-gray-50 disabled:cursor-not-allowed"
                  />
                </div>

                {errorMsg && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={state === 'verifying' || code.length < 4}
                  className="w-full bg-brand-navy text-white font-bold py-3.5 rounded-xl text-base hover:bg-brand-navy-dark transition-colors shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {state === 'verifying' ? 'Signing you in...' : 'Sign in'}
                </button>
              </form>

              <div className="flex items-center justify-between text-xs pt-2">
                <button
                  type="button"
                  onClick={resetToEmail}
                  className="text-brand-navy underline hover:text-brand-navy-dark"
                >
                  Use a different email
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault()
                    setCode('')
                    setErrorMsg(null)
                    handleSendCode(e)
                  }}
                  disabled={state === 'verifying'}
                  className="text-brand-navy underline hover:text-brand-navy-dark disabled:opacity-50"
                >
                  Resend code
                </button>
              </div>
            </div>
          ) : method === 'password' ? (
            <form onSubmit={handlePasswordSignIn} className="space-y-4">
              <div>
                <label htmlFor="email-pw" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email
                </label>
                <input
                  id="email-pw"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={state !== 'idle'}
                  placeholder="you@dmkeith.com"
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent disabled:bg-gray-50"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={state !== 'idle'}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent disabled:bg-gray-50"
                />
              </div>
              {errorMsg && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
                  {errorMsg}
                </div>
              )}
              <button
                type="submit"
                disabled={state !== 'idle'}
                className="w-full bg-brand-navy text-white font-bold py-3.5 rounded-xl text-base hover:bg-brand-navy-dark transition-colors shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {state !== 'idle' ? 'Signing you in...' : 'Sign in'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={state === 'sending'}
                  placeholder="you@dmkeith.com"
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-brand-navy focus:border-transparent disabled:bg-gray-50 disabled:cursor-not-allowed"
                />
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={state === 'sending'}
                className="w-full bg-brand-navy text-white font-bold py-3.5 rounded-xl text-base hover:bg-brand-navy-dark transition-colors shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {state === 'sending'
                  ? 'Sending code...'
                  : 'Send sign-in code'}
              </button>

              <p className="text-xs text-gray-500 text-center pt-2">
                By signing in you agree to use Grimsby Sales Coach for legitimate
                workplace coaching only. Personal customer details should
                never be entered.
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
