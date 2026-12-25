/**
 * Grimsby Sales Coach — auth/session helpers
 *
 * Server-side only. Used from React Server Components, route handlers
 * and server actions to read the current authenticated user and their
 * profile (role, dealership_id, seat_status).
 *
 * For client components, use createClient() from lib/supabase/client.ts
 * and call supabase.auth.getUser() directly.
 */

import { createClient } from '@/lib/supabase/server'

export type SessionUser = {
  id: string
  email: string | null
  display_name: string | null
  role: 'staff' | 'manager' | 'admin'
  dealership_id: string | null
  seat_status: 'free' | 'active' | 'cancelled' | 'paused'
  /** Populated by migration 0005_onboarding.sql */
  job_title: 'sales_executive' | 'sales_manager' | 'transaction_manager' | 'dealer_principal' | null
  dealership_name: string | null
  dealership_brand: string | null
  dealership_city: string | null
  preferred_language: string
  onboarding_complete: boolean
  /** Populated by migration 0007_trial_enforcement.sql */
  subscription_status: 'trialing' | 'active' | 'past_due' | 'cancelled' | 'incomplete' | 'paused'
  trial_ends_at: string | null  // ISO string, null until onboarding completes
}

/**
 * The Grimsby Sales Coach is a free internal tool for the D. M. Keith Grimsby
 * sales team. There are no trials, subscriptions or passes. These helpers are
 * kept so existing call sites compile; every signed-in user has access.
 */
export function isTrialExpired(_user: SessionUser): boolean {
  return false
}

export function hasAppAccess(_user: SessionUser): boolean {
  return true
}

export async function hasAppAccessWithPass(_user: SessionUser): Promise<boolean> {
  return true
}

export function trialDaysRemaining(_user: SessionUser): number | null {
  return null
}

/**
 * Returns the current authenticated user along with their profile row,
 * or null if not signed in.
 *
 * Reads cookies via the server client. Safe to call from RSCs.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select(
      'display_name, role, dealership_id, seat_status, job_title, dealership_name, dealership_brand, dealership_city, preferred_language, onboarding_complete, subscription_status, trial_ends_at'
    )
    .eq('id', user.id)
    .single()

  return {
    id: user.id,
    email: user.email ?? null,
    display_name: profile?.display_name ?? null,
    role: (profile?.role as SessionUser['role']) ?? 'staff',
    dealership_id: profile?.dealership_id ?? null,
    seat_status: (profile?.seat_status as SessionUser['seat_status']) ?? 'free',
    job_title: (profile?.job_title as SessionUser['job_title']) ?? null,
    dealership_name: (profile?.dealership_name as string) ?? null,
    dealership_brand: (profile?.dealership_brand as string) ?? null,
    dealership_city: (profile?.dealership_city as string) ?? null,
    preferred_language: (profile?.preferred_language as string) ?? 'en',
    onboarding_complete: (profile?.onboarding_complete as boolean) ?? false,
    subscription_status: (profile?.subscription_status as SessionUser['subscription_status']) ?? 'trialing',
    trial_ends_at: (profile?.trial_ends_at as string) ?? null,
  }
}

/**
 * Returns true if there is an authenticated user. Faster than getSessionUser()
 * because it does not hit the profiles table.
 */
export async function isSignedIn(): Promise<boolean> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return !!user
}

/**
 * Returns true if the current user has manager or admin role.
 * Returns false if not signed in.
 */
export async function isManager(): Promise<boolean> {
  const user = await getSessionUser()
  return user?.role === 'manager' || user?.role === 'admin'
}
