/** @type {import('next').NextConfig} */
const nextConfig = {
  // ── Performance ──────────────────────────────────────────────────────────
  // Compress responses — important for SA mobile on metered data.
  compress: true,

  // Strict mode catches rendering bugs early — no perf cost in prod.
  reactStrictMode: true,

  // Next 14 requires this flag for instrumentation.ts to run, which is how
  // Sentry initialises SERVER + EDGE error reporting (route handlers, server
  // components). Without it only browser errors are captured. Default-on in
  // Next 15, so this line can be removed after a Next 15 upgrade.
  experimental: {
    instrumentationHook: true,
  },

  // ── Images ───────────────────────────────────────────────────────────────
  images: {
    formats: ['image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },

  // ── HTTP headers ─────────────────────────────────────────────────────────
  async headers() {
    return [
      {
        // Cache Next.js static chunks forever (content-hashed, safe).
        source: '/_next/static/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        // API routes: never cache (live data, auth-gated).
        source: '/api/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
      {
        // Sales-pack static files — 1 hour, then SWR.
        source: '/sales-pack/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' },
        ],
      },
    ]
  },
}

// Wrap with Sentry if a DSN is configured. When no DSN is set, the
// wrapper is a passthrough — no Sentry network calls happen, but the
// build still succeeds. This means we can deploy WITHOUT setting up
// Sentry yet, and turn it on later by just setting the env vars.
let exported = nextConfig
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { withSentryConfig } = require('@sentry/nextjs')
  exported = withSentryConfig(nextConfig, {
    silent: true,
    // Don't try to upload source maps in dev or when no auth token present
    disableServerWebpackPlugin: !process.env.SENTRY_AUTH_TOKEN,
    disableClientWebpackPlugin: !process.env.SENTRY_AUTH_TOKEN,
  })
} catch {
  // @sentry/nextjs not installed yet — fine, ship without it
}

module.exports = exported
