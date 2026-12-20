/**
 * Grimsby Sales Coach — Sentry edge (Edge runtime) config
 *
 * Reports errors from middleware and any edge-runtime route handlers.
 */

import * as Sentry from '@sentry/nextjs'

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 0.1,
    environment: process.env.NODE_ENV,
    initialScope: {
      tags: { app: 'grimsby-sales-coach', surface: 'edge' },
    },
  })
}
