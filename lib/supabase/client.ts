/**
 * Grimsby Sales Coach — Supabase BROWSER client
 *
 * Used in client components (React components with "use client").
 * Talks to Supabase with the public anon key under the user's session.
 * RLS policies enforce all access control.
 *
 * NEVER import this file from a server component or route handler —
 * use lib/supabase/server.ts there instead.
 */

import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
