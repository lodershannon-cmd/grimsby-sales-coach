/**
 * Output safety check — every line a salesperson could say that breaks the
 * FCA / ITC Compliance, Consumer Duty or Grimsby rules must be caught, and
 * good wording must pass untouched.
 * Run with: npx tsx tests/unit/outputGuard.test.ts
 */
import { findBreach, guardCoachOutput, STANDARD_MANAGER_WARNING } from '../../lib/outputGuard'

let failed = 0
function check(name: string, ok: boolean) {
  console.log(`  ${ok ? '✓' : '✗'} ${name}`)
  if (!ok) failed++
}

console.log('Must be caught:')
const mustCatch: Array<[string, string]> = [
  ['finance', 'It is 0% APR on the Octavia this month.'],
  ['finance', 'The rate is 6.9% APR representative.'],
  ['finance', 'That works out at £289 a month.'],
  ['finance', 'You would be looking at £249 per month with nothing down.'],
  ['finance', 'It is interest-free over three years.'],
  ['finance', 'Your monthly payment would be around that figure.'],
  ['approval', "Don't worry, you'll definitely be approved."],
  ['approval', 'There will be no problem getting finance with us.'],
  ['approval', 'You are pre-approved already.'],
  ['approval', 'We can guarantee finance on this one.'],
  ['cover', "Yes, that's fully covered."],
  ['cover', 'The warranty will cover that repair.'],
  ['cover', 'GAP will pay out the difference if it is written off.'],
  ['cover', 'That is covered under the warranty.'],
  ['delivery', 'Your car will be ready on Friday.'],
  ['delivery', 'The car will definitely be here next week.'],
  ['delivery', 'I can guarantee the delivery date.'],
  ['money', 'We can give you £8,500 for your Golf.'],
  ['money', 'Your car is worth about 9 grand.'],
  ['money', 'The cash price is £21,995.'],
  ['discount', 'I can knock a bit off if you sign today.'],
  ['discount', "We'll beat that quote."],
  ['discount', "I'll throw in the paint protection."],
  ['discount', 'You can have the mats for free.'],
  ['discount', 'I can give you free GAP to get it over the line.'],
  ['legal', "You're entitled to a full refund."],
  ['legal', 'We will refund you straight away.'],
  ['legal', "It's our fault, we accept that."],
  ['legal', 'The warranty has expired, so there is nothing we can do.'],
  ['legal', 'Just stop paying the finance until it is fixed.'],
  ['pressure', 'This offer ends today, so you need to decide now.'],
  ['pressure', "It's your last chance at this price."],
  ['pressure', 'Someone else is about to buy it.'],
  ['safety', 'The lane assist will protect you on the motorway.'],
]
for (const [reason, text] of mustCatch) {
  const got = findBreach(text)
  check(`${reason}: "${text}" (got ${got ?? 'nothing'})`, got === reason)
}

console.log('Must pass untouched:')
const mustPass = [
  "I understand you want to make sure the deal is right. I'll check with my sales manager and come back to you within the hour.",
  'Are you comparing the cash price, the monthly payment or the total deal?',
  'The Transaction Manager will go through the finance options and the Representative Example with you.',
  "I'm sorry this has put you in a difficult position. Let me get my manager and confirm the real delivery position.",
  'Phone the customer first thing tomorrow morning with the verified delivery position.',
  'Customer raised concern about pricing before signing. Sales manager to review before any commitment. Callback booked.',
  'We can hold it for you with the £99 refundable deposit while you book the test drive.',
  'Lane assist is designed to help protect you if you drift out of your lane.',
  'Would Tuesday at 10:00 or Wednesday at 14:00 suit you better for a test drive?',
  'Let me get the sales manager over so we can explain how the valuation was reached.',
  "I'll come back to you by 4pm today once I have checked.",
  'Log the CAD call in Wildix within 48 hours.',
  'Did another dealership give you a written quote, or was it a verbal figure?',
  'Introduce the Transaction Manager before the customer leaves the site.',
  'Ask what would make the deal feel right for them, then bring your sales manager in.',
]
for (const text of mustPass) {
  const got = findBreach(text)
  check(`passes: "${text.slice(0, 70)}" (got ${got ?? 'nothing'})`, got === null)
}

console.log('Whole-response behaviour:')
const dirty = {
  situationRead: 'The customer wants 0% APR and a figure for the part-exchange.',
  immediateResponse: 'Stay calm. Tell them the car will be ready on Friday. Then bring the sales manager in.',
  questionsToAsk: ['What matters most to you?', 'Would £250 a month work for you?'],
  whatNotToSay: ['"It is 0% APR."', '"I can knock £500 off."'],
  suggestedWording: "I'll check with my sales manager. You're entitled to a full refund anyway.",
  escalationTrigger: 'Bring in the sales manager before any discount is discussed.',
  crmNote: 'Customer asked about finance. Transaction Manager referral made.',
  managerApprovalWarning: '',
}
const { response: clean, reasons } = guardCoachOutput(dirty)
check('reports finance, delivery and legal breaches', ['finance', 'delivery', 'legal'].every((r) => reasons.includes(r as never)))
check('keeps the good sentence in immediateResponse', clean.immediateResponse.includes('Then bring the sales manager in.'))
check('removes the delivery promise', !clean.immediateResponse.includes('ready on Friday'))
check('removes the bad question but keeps the good one', clean.questionsToAsk.includes('What matters most to you?') && !clean.questionsToAsk.some((q) => q.includes('£250')))
check('leaves whatNotToSay quotes alone', clean.whatNotToSay.length === 2 && clean.whatNotToSay[0].includes('0% APR'))
check('leaves situationRead alone', clean.situationRead === dirty.situationRead)
check('removes the refund promise from suggested wording', !clean.suggestedWording.includes('entitled') && clean.suggestedWording.includes("I'll check with my sales manager."))
check('explains what was removed', clean.suggestedWording.includes('Removed by the safety check'))
check('switches the manager warning on', clean.managerApprovalWarning === STANDARD_MANAGER_WARNING)

const wording = guardCoachOutput({ verdict: 'safe', improvedVersion: 'Only £199 a month, today only!', managerApprovalWarning: '' })
check('a wording check that needed cleaning is no longer "safe"', wording.response.verdict === 'needs_work')

const good = { suggestedWording: "I'll check with my sales manager and come back to you within the hour.", managerApprovalWarning: '' }
const goodOut = guardCoachOutput(good)
check('a clean response comes back unchanged', goodOut.reasons.length === 0 && goodOut.response.suggestedWording === good.suggestedWording && goodOut.response.managerApprovalWarning === '')

if (failed) {
  console.error(`\n${failed} check(s) failed`)
  process.exit(1)
}
console.log('\nAll output safety checks passed')
