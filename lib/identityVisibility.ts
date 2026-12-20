/**
 * Grimsby Sales Coach — identity visibility (gated by who pays for the seat)
 *
 * One place that decides whether a manager / dealer principal may see a
 * sales executive's real name, or only an anonymised label.
 *
 * THE RULE (Shannon, 2026-05-20):
 *   • Self-funded seat — the sales exec pays their own R49/month → ALWAYS anonymous to
 *     the dealer. The tool holds no customer data and breaches nothing, so a
 *     dealer cannot stop a self-paying sales exec using it, and cannot see who they are.
 *   • Dealer-funded seat — the dealership pays → it becomes a management tool and
 *     names MAY be shown, but only if the dealer principal opts in
 *     (dealerships.show_staff_names = true). Default stays anonymous.
 *
 * UK GDPR-safe by default: when the funding source is unknown (e.g. the data has
 * not been migrated/populated yet), this treats the seat as self-funded and
 * keeps the sales exec anonymous. Showing a name is always the deliberate, opted-in
 * path — never the accident.
 *
 * Pure module — no DB, no React, no I/O. Easy to unit-test and reuse from both
 * server components and route handlers. See docs/identity-visibility.md for the
 * schema (migration 0011) and the exact surfaces to wire this into.
 */

export type SeatFunding = 'self' | 'dealer'

export interface IdentityVisibilityInput {
  /** Who pays for this seat. Unknown/null is treated as 'self' (UK GDPR-safe). */
  seatFunding: SeatFunding | null | undefined
  /** dealerships.show_staff_names — the dealer's opt-in to see names. */
  dealershipShowsNames: boolean | null | undefined
  /** The sales executive's real display name, if known. */
  realName: string | null | undefined
  /** Anonymised label to show when the name must be hidden. Default 'Team member'. */
  fallbackLabel?: string
}

export type IdentityVisibilityReason =
  | 'self_funded_private' // sales exec pays — always hidden from the dealer
  | 'dealer_funded_opted_out' // dealer pays but has not turned names on
  | 'dealer_funded_shown' // dealer pays AND opted in — name shown
  | 'unknown_safe_default' // funding unknown — defaulted to private

export interface ResolvedIdentity {
  /** What the dealer/manager sees — the real name, or the anonymised label. */
  displayLabel: string
  /** True when the dealer is NOT allowed to see the real name. */
  isAnonymousToDealer: boolean
  reason: IdentityVisibilityReason
}

const DEFAULT_FALLBACK = 'Team member'

/**
 * Decide what a dealer/manager may see for one sales executive.
 *
 * Self-funded (or unknown) → anonymised label, always.
 * Dealer-funded → real name only if the dealership has opted in; otherwise
 * the anonymised label.
 */
export function resolveStaffIdentity(input: IdentityVisibilityInput): ResolvedIdentity {
  const fallback = (input.fallbackLabel?.trim() || DEFAULT_FALLBACK).trim()
  const name = input.realName?.trim()
  const safeName = name && name.length > 0 ? name : fallback

  // Funding unknown → UK GDPR-safe default: keep the sales exec private.
  if (input.seatFunding == null) {
    return {
      displayLabel: fallback,
      isAnonymousToDealer: true,
      reason: 'unknown_safe_default',
    }
  }

  // Self-funded → never visible to the dealer, no matter the dealer's setting.
  if (input.seatFunding === 'self') {
    return {
      displayLabel: fallback,
      isAnonymousToDealer: true,
      reason: 'self_funded_private',
    }
  }

  // Dealer-funded → visible only if the dealer principal opted in.
  if (input.dealershipShowsNames === true) {
    return {
      displayLabel: safeName,
      isAnonymousToDealer: false,
      reason: 'dealer_funded_shown',
    }
  }

  return {
    displayLabel: fallback,
    isAnonymousToDealer: true,
    reason: 'dealer_funded_opted_out',
  }
}

/** Convenience wrapper when you only need the label to show. */
export function resolveStaffDisplayName(input: IdentityVisibilityInput): string {
  return resolveStaffIdentity(input).displayLabel
}

/**
 * True when the dealer/manager is allowed to see this sales exec's real name.
 * Handy for guarding a name link/button without resolving the label.
 */
export function dealerMaySeeName(
  seatFunding: SeatFunding | null | undefined,
  dealershipShowsNames: boolean | null | undefined
): boolean {
  return seatFunding === 'dealer' && dealershipShowsNames === true
}
