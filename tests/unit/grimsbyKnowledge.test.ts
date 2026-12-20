/**
 * Checks that Grimsby guidance is what the coach retrieves for common
 * Grimsby situations, and that no South African or P&L content leaks in.
 * Run with: npx tsx tests/unit/grimsbyKnowledge.test.ts
 */
import { retrieveKnowledge, buildKnowledgeAddendum } from '../../lib/knowledge'
import { GRIMSBY_CONTEXT } from '../../lib/prompts/grimsbyContext'
import { SYSTEM_PROMPT } from '../../lib/coachPrompt'

let failed = 0
function check(name: string, ok: boolean) {
  console.log(`  ${ok ? '✓' : '✗'} ${name}`)
  if (!ok) failed++
}

const cases: Array<[string, string]> = [
  ['customer says it is too far to come to Grimsby', 'grimsby-objections'],
  ['customer wants a value for his part-exchange over the phone', 'grimsby-used-px'],
  ['how do I write the auto trader attention grabber', 'grimsby-used-selling'],
  ['customer wants a figure for his BMW part exchange today', 'grimsby-used-px'],
  ['how many photos do I need on eVA for the px', 'grimsby-used-px'],
  ['customer wants to reserve the used car, is it secured', 'grimsby-used-selling'],
  ['customer asked how many years the tyre and alloy cover lasts', 'grimsby-itc-finance-insurance'],
  ['customer complaint about GAP insurance paperwork', 'grimsby-itc-finance-insurance'],
  ['how is my commission worked out this quarter', 'grimsby-pay-plan-2027'],
  ['can I give the paint protection free to close the deal', 'grimsby-pay-plan-2027'],
  ['what happens if I miss the CAD call', 'grimsby-pay-plan-2027'],
  ['customer asked for 0% APR in a text message', 'grimsby-deal-products'],
  ['lead not answering, what do I put in the note', 'grimsby-leads'],
  ['customer wants to reject the car and get a refund', 'grimsby-complaints-compliance'],
  ['what is the warranty on a BYD', 'grimsby-brands'],
]
for (const [query, expected] of cases) {
  const ids = retrieveKnowledge(query).map((d) => d.id)
  check(`"${query}" retrieves ${expected} (got ${ids.join(', ') || 'nothing'})`, ids.includes(expected))
}

const allText = SYSTEM_PROMPT + buildKnowledgeAddendum('finance popia privacy greeting meet customer')
check('main prompt carries the Grimsby context', SYSTEM_PROMPT.includes(GRIMSBY_CONTEXT))
check('no UK GDPR guide retrieved', !/UK GDPR STAFF GUIDE/.test(allText))
check('no rand amounts', !/\bR\d{3,}/.test(SYSTEM_PROMPT))
check('no site loss figures', !/369,566|£872,000|103,608/.test(allText))
const payDoc = retrieveKnowledge('commission pay plan').map((d) => d.excerpt).join(' ')
check('pay plan holds no personal names', !/William Green|Jamie Mapley|Lewis Tuck|Adele Pascoe|Owen Dawson|Christopher Wood|Mitchell McMillan|Ebony|James Bryan/.test(payDoc))

console.log(failed ? `\n  ${failed} failed` : '\n  all passed')
if (failed) process.exit(1)
