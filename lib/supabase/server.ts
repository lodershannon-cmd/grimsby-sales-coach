/**
 * Grimsby Sales Coach — Supabase SERVER client (RSC + route handlers)
 *
 * Used in:
 *   - React Server Components
 *   - Route handlers (app/api/*)
 *   - Server actions
 *
 * Talks to Supabase with the public anon key under the user's session
 * (loaded from cookies). RLS policies enforce all access control.
 *
 * NEVER use this from a client component — use lib/supabase/client.ts there.
 * NEVER use this for admin operations that need to bypass RLS — use lib/supabase/admin.ts.
 */

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // setAll called from a Server Component — middleware will refresh the session.
          }
        },
      },
    }
  )
}
