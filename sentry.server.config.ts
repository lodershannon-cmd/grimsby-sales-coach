/**
 * Grimsby Sales Coach — Sentry server (Node) config
 *
 * Reports errors from Next.js server components, route handlers and
 * server actions. Uses SENTRY_DSN (server-only, no NEXT_PUBLIC prefix).
 *
 * No-op when DSN is missing.
 */

import * as Sentry from '@sentry/nextjs'

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 0.1,
    environment: process.env.NODE_ENV,
    initialScope: {
      tags: { app: 'grimsby-sales-coach', surface: 'server' },
    },
  })
}
