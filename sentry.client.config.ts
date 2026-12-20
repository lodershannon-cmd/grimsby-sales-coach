/**
 * Grimsby Sales Coach — Sentry client (browser) config
 *
 * Initialised once per browser session. Reports JavaScript errors and
 * unhandled promise rejections from the React app to Sentry.
 *
 * If NEXT_PUBLIC_SENTRY_DSN is not set, the SDK becomes a no-op — no
 * network calls, no errors thrown. Safe to deploy without a DSN.
 *
 * Privacy: tracesSampleRate is low because we don't yet have a privacy
 * review of what trace payloads contain. Bump later once that review
 * happens.
 */

import * as Sentry from '@sentry/nextjs'

if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 0.1,
    // Don't capture rich session replays for now — privacy review pending.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    // Tag with app identity for filtering inside Sentry
    environment: process.env.NODE_ENV,
    initialScope: {
      tags: { app: 'grimsby-sales-coach', surface: 'client' },
    },
  })
}
