/**
 * Grimsby Sales Coach — Next.js instrumentation hook
 *
 * Loaded once per server runtime. Wires Sentry based on which runtime is
 * starting (Node, Edge, etc.). See:
 *   https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 *   https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/
 */

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config')
  }
  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config')
  }
}

export async function onRequestError(...args: Parameters<typeof import('@sentry/nextjs').captureRequestError>) {
  const Sentry = await import('@sentry/nextjs')
  return Sentry.captureRequestError(...args)
}
