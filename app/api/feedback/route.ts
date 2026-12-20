import { NextRequest, NextResponse } from 'next/server'
import {
  CATEGORY_LABELS,
  ROLE_LABELS,
  SituationCategory,
  UserRole,
} from '@/lib/types'
import { checkRateLimit, getClientKey } from '@/lib/rateLimit'
import { createClient } from '@/lib/supabase/server'

/**
 * POST /api/feedback
 *
 * Append-only feedback capture.
 *
 * Captures only:
 *   - role code
 *   - category code
 *   - feedbackType: "helpful" | "not_quite_right"
 *
 * Does NOT capture:
 *   - scenario text
 *   - AI response text
 *   - IP address
 *   - any user identifier
 *
 * Storage: coaching_feedback table in Supabase (see 0003_feedback.sql).
 * RLS allows anonymous inserts — no auth required. Managers can read
 * aggregate data from the dashboard.
 */

interface ApiErrorBody {
  error: string
  code: 'BAD_REQUEST' | 'RATE_LIMITED' | 'WRITE_ERROR'
}

const VALID_ROLES = Object.keys(ROLE_LABELS) as UserRole[]
const VALID_CATEGORIES = Object.keys(CATEGORY_LABELS) as SituationCategory[]
const VALID_FEEDBACK_TYPES = ['helpful', 'not_quite_right'] as const
type FeedbackType = (typeof VALID_FEEDBACK_TYPES)[number]

function isValidRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (VALID_ROLES as string[]).includes(value)
}

function isValidCategory(value: unknown): value is SituationCategory {
  return (
    typeof value === 'string' && (VALID_CATEGORIES as string[]).includes(value)
  )
}

function isValidFeedback(value: unknown): value is FeedbackType {
  return (
    typeof value === 'string' &&
    (VALID_FEEDBACK_TYPES as readonly string[]).includes(value)
  )
}

function errorResponse(
  body: ApiErrorBody,
  status: number
): NextResponse<ApiErrorBody> {
  return NextResponse.json(body, { status })
}

export async function POST(req: NextRequest) {
  // Rate limit FIRST — reuse the same in-memory bucket as /api/coach
  const limit = checkRateLimit(getClientKey(req))
  if (!limit.allowed) {
    return NextResponse.json<ApiErrorBody>(
      {
        error: `Too many requests. Please wait ${limit.retryAfterSeconds} second${limit.retryAfterSeconds === 1 ? '' : 's'} and try again.`,
        code: 'RATE_LIMITED',
      },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      }
    )
  }

  // Parse body
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return errorResponse(
      { error: 'Invalid request body. Expected JSON.', code: 'BAD_REQUEST' },
      400
    )
  }

  if (!body || typeof body !== 'object') {
    return errorResponse(
      { error: 'Invalid request body.', code: 'BAD_REQUEST' },
      400
    )
  }

  const { role, category, feedbackType } = body as {
    role?: unknown
    category?: unknown
    feedbackType?: unknown
  }

  if (!isValidRole(role)) {
    return errorResponse(
      { error: 'Invalid or missing role.', code: 'BAD_REQUEST' },
      400
    )
  }
  if (!isValidCategory(category)) {
    return errorResponse(
      { error: 'Invalid or missing category.', code: 'BAD_REQUEST' },
      400
    )
  }
  if (!isValidFeedback(feedbackType)) {
    return errorResponse(
      { error: 'Invalid or missing feedbackType.', code: 'BAD_REQUEST' },
      400
    )
  }

  // Insert into Supabase — no user identifier, no PII.
  const supabase = await createClient()
  const { error: dbError } = await supabase
    .from('coaching_feedback')
    .insert({
      role,
      category,
      feedback_type: feedbackType,
    })

  if (dbError) {
    console.error('[api/feedback] DB insert failed', dbError)
    return errorResponse(
      {
        error: 'Could not record feedback. Please try again.',
        code: 'WRITE_ERROR',
      },
      500
    )
  }

  return NextResponse.json({ ok: true }, { status: 200 })
}
