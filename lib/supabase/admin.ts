/**
 * Grimsby Sales Coach — Supabase ADMIN client (service-role, bypasses RLS)
 *
 * Used ONLY in server-side code that legitimately needs to bypass RLS:
 *   - Webhook handlers (Stripe, Supabase Auth)
 *   - Background jobs
 *   - Admin operations (writing to audit_log, usage_events)
 *   - System operations (creating manager_approval_queue entries)
 *
 * DANGER: this client uses the service_role key, which bypasses every
 * Row-Level Security policy. NEVER use it on behalf of an authenticated
 * user without explicit authorisation checks. NEVER expose it to the
 * browser. NEVER import it from a client component.
 *
 * For normal authenticated requests, use lib/supabase/server.ts.
 */

import { createClient as createSupabaseClient } from '@supabase/supabase-js'

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !key) {
    throw new Error(
      'Supabase admin client requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars.'
    )
  }

  return createSupabaseClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
