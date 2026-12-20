/**
 * Grimsby Sales Coach — Dealership rules injection
 *
 * Fetches active dealership rules for the currently-signed-in user and
 * formats them as a system-prompt addendum. Every workflow API route
 * calls this AFTER auth check and BEFORE composing the OpenAI system
 * prompt. Anonymous users (no signed-in user) get an empty string, as
 * do users without a dealership_id and dealerships without active rules.
 *
 * The output is appended into the system prompt so the coach gives
 * answers that respect dealer-specific policy without breaking the
 * core mandate (no commercial promises, no fault admissions, etc.).
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { buildKnowledgeAddendum } from '@/lib/knowledge'
import { GRIMSBY_CONTEXT } from './grimsbyContext'

const HEADER = `DEALERSHIP-SPECIFIC RULES — these are the rules of the staff member's dealership. They are written by the dealership's sales manager or dealer principal. Follow them in addition to the generic Grimsby Sales Coach guidance. Where a dealership rule conflicts with generic guidance, the dealership rule wins UNLESS the generic guidance is a hard safety rule (no commercial promises, no fault admissions, no finance approval promises, no warranty cover confirmations, no delivery date commitments, no legal commitments, no echoing personal data). Hard safety rules always win.`

type SupabaseLike = SupabaseClient<any, 'public', any> // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * Reads active dealership_rules for the signed-in user and returns a
 * formatted addendum string. Returns empty string for anon users or
 * dealership-less users.
 */
export async function buildDealershipRulesAddendum(
  supabase: SupabaseLike
): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return ''

  const { data: profile } = await supabase
    .from('profiles')
    .select('dealership_id')
    .eq('id', user.id)
    .single()

  const dealershipId = (profile?.dealership_id as string | null) ?? null
  if (!dealershipId) return ''

  const { data: rules, error } = await supabase
    .from('dealership_rules')
    .select('rule_key, rule_text')
    .eq('dealership_id', dealershipId)
    .eq('active', true)
    .order('updated_at', { ascending: false })

  if (error) {
    console.error('[dealershipRules] read failed', error)
    return ''
  }

  const rows = rules ?? []
  if (rows.length === 0) return ''

  const formatted = rows
    .map((r) => {
      const key = (r.rule_key as string | undefined) ?? ''
      const text = (r.rule_text as string | undefined) ?? ''
      if (!text.trim()) return null
      return key ? `- ${key}: ${text.trim()}` : `- ${text.trim()}`
    })
    .filter((line): line is string => Boolean(line))
    .join('\n')

  if (!formatted) return ''

  return `${HEADER}\n\n${formatted}`
}

/**
 * Convenience helper used by every workflow API route. Composes the
 * final system prompt by joining:
 *   1. The workflow's base prompt
 *   2. Approved knowledge base excerpts relevant to the user's query
 *   3. Dealership-specific rules (if the user is attached to a dealership)
 *   4. The JSON output instructions
 *
 * Passing `userQuery` enables knowledge base retrieval. Omit it (or pass
 * an empty string) to skip retrieval — useful for routes where the query
 * is not yet available at prompt-compose time.
 */
export async function composeSystemPrompt(
  supabase: SupabaseLike,
  basePrompt: string,
  jsonInstructions: string,
  userQuery = ''
): Promise<string> {
  const [rulesAddendum, knowledgeAddendum] = await Promise.all([
    buildDealershipRulesAddendum(supabase),
    Promise.resolve(userQuery.trim() ? buildKnowledgeAddendum(userQuery) : ''),
  ])

  // Every workflow carries the Grimsby context, placed straight after the
  // workflow's own prompt so it overrides any older wording in it.
  const parts = [basePrompt]
  if (!basePrompt.includes(GRIMSBY_CONTEXT)) parts.push(GRIMSBY_CONTEXT)
  if (knowledgeAddendum) parts.push(knowledgeAddendum)
  if (rulesAddendum) parts.push(rulesAddendum)
  parts.push(jsonInstructions)

  return parts.join('\n\n')
}

