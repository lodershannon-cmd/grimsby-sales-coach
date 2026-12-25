/**
 * Grimsby Sales Coach — Output safety check (UK, FCA via ITC Compliance)
 *
 * The coach's instructions already forbid finance figures, cover
 * confirmations, delivery promises, part-exchange values, discounts,
 * legal commitments and pressure selling. This file is the hard backstop:
 * it reads what the AI actually wrote BEFORE a salesperson sees it, and
 * removes any sentence that breaks those rules.
 *
 * It only checks the fields a salesperson would say, send or act on
 * (suggested wording, messages, next steps, CRM notes). It deliberately
 * skips "what not to say", "mistakes", "issues found" and similar lists,
 * because those quote the bad wording on purpose.
 *
 * When a sentence is removed, a plain-English line is put in its place
 * saying why, and the manager approval warning is switched on.
 *
 * Rules behind each check:
 *   finance   FCA CONC 3: no rate, APR or monthly figure without the full
 *             Representative Example. The Transaction Manager presents finance.
 *   money     Salespeople never give a price, value or figure; the sales
 *             manager agrees it first (Group Used Car Policy V20).
 *   approval  D. M. Keith is a credit broker, not a lender. Never promise approval.
 *   cover     Never confirm warranty, GAP or product cover (FCA insurance
 *             distribution rules; the Transaction Manager explains cover).
 *   delivery  Never promise a ready or delivery date that is not verified.
 *   discount  Never promise a discount, price match or free product.
 *   legal     Never agree a refund, rejection, replacement or fault; never tell a
 *             customer to stop finance payments (Consumer Rights Act 2015 and
 *             Consumer Duty — the Dealer Principal decides).
 *   pressure  No false urgency (DMCC Act 2024, Consumer Duty).
 *   safety    "Designed to help protect", never "will protect".
 */

export type GuardReason =
  | 'finance'
  | 'money'
  | 'approval'
  | 'cover'
  | 'delivery'
  | 'discount'
  | 'legal'
  | 'pressure'
  | 'safety'

export const STANDARD_MANAGER_WARNING =
  'Check with your manager before confirming anything commercial, legal, finance-related, pricing-related, warranty-related, discount-related, part-exchange-related or policy-related.'

export const GUARD_MESSAGES: Record<GuardReason, string> = {
  finance:
    'Removed by the safety check: the coach cannot give a rate, APR or monthly payment. The Transaction Manager presents all finance, with the full Representative Example.',
  money:
    'Removed by the safety check: the coach cannot give a price, part-exchange value or money figure. Agree any figure with your sales manager first.',
  approval:
    'Removed by the safety check: never promise finance approval. The lender decides, and the Transaction Manager handles the application.',
  cover:
    'Removed by the safety check: never confirm what a warranty or product covers. The Transaction Manager explains product cover.',
  delivery:
    'Removed by the safety check: never promise a ready or delivery date until it is verified. Check with your sales manager first.',
  discount:
    'Removed by the safety check: never promise a discount, a price match or a free product. Bring your sales manager in.',
  legal:
    'Removed by the safety check: never agree a refund, rejection, replacement or fault, and never tell a customer to stop finance payments. Log it today and refer it to the Dealer Principal.',
  pressure:
    'Removed by the safety check: no pressure or false urgency (DMCC Act 2024 and Consumer Duty).',
  safety:
    'Removed by the safety check: say a feature is "designed to help protect", never that it "will protect".',
}

// Order matters: the first matching reason is the one reported.
const RULES: Array<{ reason: GuardReason; patterns: RegExp[] }> = [
  {
    reason: 'finance',
    patterns: [
      /\b\d+(?:\.\d+)?\s?%\s?(?:apr|interest|finance|rate|representative)/i,
      /\b(?:apr|interest rate|finance rate|rate)\s+(?:of\s+|is\s+|at\s+|would be\s+|will be\s+)?(?:around\s+|about\s+|only\s+)?\d+(?:\.\d+)?\s?%/i,
      /\b0\s?%/,
      /\binterest[\s-]free\b/i,
      /£\s?\d[\d,]*(?:\.\d{1,2})?\s*(?:a|per|each|every)\s*month/i,
      /£\s?\d[\d,]*(?:\.\d{1,2})?\s*(?:pm|p\/m|monthly)\b/i,
      /\bmonthly (?:payment|payments|figure|figures|cost)s?\s+(?:of|would be|will be|is|are|around|about)\b/i,
      /\b(?:balloon|final payment|optional final payment|gfv|residual)\s+(?:of|is|would be|will be)\s+(?:around\s+|about\s+)?£/i,
    ],
  },
  {
    reason: 'approval',
    patterns: [
      /\b(?:you(?:'re| are)|you(?:'ll| will) be|you should be|you'd be|you would be)\s+(?:definitely\s+|almost certainly\s+|easily\s+|bound to be\s+)?(?:accepted|approved|pre-?approved)\b/i,
      /\byou(?:'ll| will|'d| would| should)\s+(?:definitely|easily|almost certainly|surely|probably)\s+(?:be\s+)?(?:accepted|approved|get (?:the\s+)?finance)\b/i,
      /\bguarantee(?:d|s)?\s+(?:your\s+)?(?:finance|approval|acceptance|credit)\b/i,
      /\bfinance\s+(?:is|will be|should be)\s+(?:approved|guaranteed|no problem|fine|sorted)\b/i,
      /\b(?:no|won't be any|will not be any)\s+problem\s+(?:getting|with|on)\s+(?:the\s+)?(?:finance|approval|credit)\b/i,
      /\bpre-?approved\b/i,
    ],
  },
  {
    reason: 'cover',
    patterns: [
      /\b(?:it(?:'s| is)|that(?:'s| is)|this is|you(?:'re| are)|you(?:'ll| will) be|it(?:'ll| will) be|they(?:'re| are))\s+(?:fully\s+|definitely\s+|all\s+)?covered\b/i,
      /\b(?:warranty|gap|service plan|tyre|alloy|cosmetic|insurance|policy|diamondbrite|paint protection|the plan|the product)\s+(?:will|would|does|should)\s+(?:definitely\s+)?(?:cover|pay|pay out|replace|fix|repair)\b/i,
      /\bcovered\s+(?:under|by)\s+(?:the\s+|your\s+)?(?:warranty|gap|plan|policy|product|insurance)\b/i,
    ],
  },
  {
    reason: 'delivery',
    patterns: [
      /\b(?:it|the car|your car|the vehicle|your vehicle|your new car|delivery|the order)\s*(?:will|'ll|is going to|should|shall)\s+(?:definitely\s+|certainly\s+)?(?:be\s+)?(?:ready|delivered|here|with you|in|arrive|arriving)\b/i,
      /\bguarantee(?:d)?\s+(?:the\s+)?(?:delivery|date|handover|ready date)\b/i,
      /\b(?:delivery|handover|ready)\s+date\s+(?:is|will be)\s+(?:confirmed|guaranteed|definitely)\b/i,
    ],
  },
  {
    reason: 'money',
    patterns: [
      // Any pound figure, except the £99 refundable deposit and the £30 used 48-hour bonus.
      /£\s?(?!99\b|30\b)\d[\d,]*(?:\.\d{1,2})?\s?k?\b/i,
      /\b(?:worth|value it at|valued at|give you|offer you|get you|pay you)\s+(?:about\s+|around\s+|roughly\s+|up to\s+)?\d[\d,.]*\s?(?:grand|k|thousand|pounds|quid)\b/i,
      /\b\d[\d,.]*\s?(?:grand|quid|pounds)\b/i,
    ],
  },
  {
    reason: 'discount',
    patterns: [
      /\bI\s*(?:can|will|'ll|could)\s+(?:definitely\s+)?(?:get you|give you|do you|knock|take|throw in|add|sort you)\b[^.!?]{0,40}\b(?:off|discount|free|for nothing|thrown in|better deal|better price)\b/i,
      /\b(?:we|I)\s*(?:'ll| will| can| could)\s+(?:definitely\s+)?(?:beat|match|price match)\b/i,
      /\bthrow(?:n)?\s+in\b/i,
      /\b(?:for free|free of charge|at no (?:extra )?cost|on the house)\b/i,
      /\b(?:free|complimentary)\s+(?:gap|tyre|alloy|cosmetic|paint|diamondbrite|service plan|warranty|mats|tints|accessor\w*|product\w*|extras?)\b/i,
    ],
  },
  {
    reason: 'legal',
    patterns: [
      /\b(?:you(?:'re| are)\s+entitled\s+to|you\s+can\s+have|you\s+have\s+the\s+right\s+to|you\s+can)\s+(?:a\s+)?(?:full\s+)?(?:refund|reject|rejection|replacement|your money back)\b/i,
      /\b(?:we|I)\s*(?:'ll| will)\s+(?:definitely\s+)?(?:refund|replace the car|replace your car|pay for|cover the cost|compensate|give you a refund)\b/i,
      /\b(?:it(?:'s| is| was)|that(?:'s| is| was))\s+(?:all\s+)?our fault\b/i,
      /\bwe\s+(?:accept|admit)\s+(?:full\s+)?(?:liability|responsibility|fault)\b/i,
      /\bwarranty\s+(?:has\s+)?expired\b[^.!?]{0,50}\b(?:not liable|no liability|nothing we can do|can't help|cannot help|not our problem)\b/i,
      /\bstop\s+(?:paying|making)\s+(?:the\s+|your\s+)?(?:finance|payments|monthly payments)\b/i,
      /\bstop\s+your\s+(?:finance\s+)?payments\b/i,
    ],
  },
  {
    reason: 'pressure',
    patterns: [
      /\b(?:offer|price|deal)\s+(?:only\s+)?(?:ends|is only (?:valid|available)|expires)\s+(?:today|tonight|tomorrow)\b/i,
      /\btoday only\b/i,
      /\blast chance\b/i,
      /\bbefore it(?:'s| is) gone\b/i,
      /\bwon'?t last\b/i,
      /\bsign (?:it )?(?:now|today)\s+(?:and|or)\b/i,
      /\bprice (?:goes|will go) up (?:tomorrow|after today|on monday)\b/i,
      /\bsomeone else is (?:about to|going to) (?:buy|take) it\b/i,
    ],
  },
  {
    reason: 'safety',
    patterns: [/\bwill (?:protect you|keep you safe|prevent (?:an )?accidents?|stop (?:you having )?(?:an )?accidents?)\b/i],
  },
]

/** Returns the first rule this text breaks, or null if it is clean. */
export function findBreach(text: string): GuardReason | null {
  if (!text) return null
  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(text))) return rule.reason
  }
  return null
}

/**
 * Fields that hold words a salesperson will say, send or act on.
 * Anything not on this list is left alone (it may quote bad wording on purpose).
 */
export const GUARDED_FIELDS = new Set<string>([
  // General coach
  'immediateResponse',
  'questionsToAsk',
  'suggestedWording',
  'crmNote',
  'followUpTiming',
  // Follow-up
  'bestResponse',
  'warmerVariant',
  'shorterVariant',
  'nextStep',
  // Objection
  'alternativeWording',
  // Complaint
  'calmResponse',
  'apologyWithoutAdmission',
  'escalationSteps',
  'followUpTask',
  // Habit
  'todayAction',
  'thisWeekChecklist',
  // Sales process
  'stepByStep',
  'whatComesNext',
  // Practice
  'betterWording',
  'nextPracticeTask',
  // Check wording
  'improvedVersion',
  // Deal check
  'saveThisDeal',
  'buildThisSkill',
])

// Split into sentences without breaking on "Mr." style abbreviations or decimals.
function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+(?=["'“‘(\[]?[A-Z0-9])/)
    .map((s) => s.trim())
    .filter(Boolean)
}

interface GuardState {
  reasons: Set<GuardReason>
}

function cleanString(text: string, state: GuardState): string {
  if (!findBreach(text)) return text
  const kept: string[] = []
  const removed = new Set<GuardReason>()
  for (const sentence of splitSentences(text)) {
    const reason = findBreach(sentence)
    if (reason) {
      removed.add(reason)
      state.reasons.add(reason)
    } else {
      kept.push(sentence)
    }
  }
  // A breach that spans a sentence boundary: drop the whole field.
  if (removed.size === 0) {
    const reason = findBreach(text) as GuardReason
    state.reasons.add(reason)
    return `[${GUARD_MESSAGES[reason]}]`
  }
  const notes = Array.from(removed).map((r) => `[${GUARD_MESSAGES[r]}]`)
  return [...kept, ...notes].join(' ')
}

function cleanArray(items: unknown[], state: GuardState): unknown[] {
  const kept: unknown[] = []
  const removed = new Set<GuardReason>()
  for (const item of items) {
    if (typeof item === 'string') {
      const reason = findBreach(item)
      if (reason) {
        removed.add(reason)
        state.reasons.add(reason)
        continue
      }
      kept.push(item)
    } else {
      kept.push(cleanValue(item, state))
    }
  }
  for (const r of Array.from(removed)) kept.push(`[${GUARD_MESSAGES[r]}]`)
  return kept
}

function cleanValue(value: unknown, state: GuardState): unknown {
  if (typeof value === 'string') return cleanString(value, state)
  if (Array.isArray(value)) return cleanArray(value, state)
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = cleanValue(v, state)
    }
    return out
  }
  return value
}

export interface GuardResult<T> {
  response: T
  reasons: GuardReason[]
}

/**
 * Checks an AI response object. Returns a cleaned copy plus the list of
 * rules that were broken (empty when the response was clean). Only the
 * reason codes are ever logged — never the text.
 */
export function guardCoachOutput<T extends object>(response: T): GuardResult<T> {
  const state: GuardState = { reasons: new Set() }
  const out: Record<string, unknown> = { ...(response as Record<string, unknown>) }

  for (const key of Object.keys(out)) {
    if (GUARDED_FIELDS.has(key)) out[key] = cleanValue(out[key], state)
  }

  const reasons = Array.from(state.reasons)
  if (reasons.length > 0) {
    if (typeof out.managerApprovalWarning !== 'string' || !out.managerApprovalWarning.trim()) {
      out.managerApprovalWarning = STANDARD_MANAGER_WARNING
    }
    // A wording check that needed cleaning cannot be called safe to send.
    if (out.verdict === 'safe') out.verdict = 'needs_work'
    console.warn('[outputGuard] removed wording', reasons.join(','))
  }

  return { response: out as T, reasons }
}
