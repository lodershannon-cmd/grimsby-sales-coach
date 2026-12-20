/**
 * Unit tests for lib/safetyFilters.ts
 *
 * Run with:  npx tsx --test tests/unit/safetyFilters.test.ts
 *   (or wire into a vitest/jest config — requires ts-node or vitest)
 *
 * These tests validate the most safety-critical code in the codebase —
 * the personal-data detection that blocks staff from submitting PII to coaching.
 */

import { checkForSensitiveData, redactText } from '../../lib/safetyFilters'

// ─── Test runner shim (works with Node 20+ --test or vitest) ─────────────────
type TestFn = () => void | Promise<void>
const results: { name: string; passed: boolean; error?: string }[] = []

function it(name: string, fn: TestFn) {
  try {
    const r = fn()
    if (r instanceof Promise) {
      r.then(() => results.push({ name, passed: true }))
       .catch((e) => results.push({ name, passed: false, error: String(e) }))
    } else {
      results.push({ name, passed: true })
    }
  } catch (e) {
    results.push({ name, passed: false, error: String(e) })
  }
}

function expect_true(condition: boolean, msg: string) {
  if (!condition) throw new Error(`FAIL: ${msg}`)
}
function expect_false(condition: boolean, msg: string) {
  if (condition) throw new Error(`FAIL: ${msg}`)
}

// ─── Tests: inputs that MUST be blocked (UK) ─────────────────────────────────

const mustBlock: Array<[string, string]> = [
  ['UK mobile, spaced', 'Customer called from 07700 900123 about the deal.'],
  ['UK mobile, no spaces', 'Ring back on 07700900123 this afternoon.'],
  ['UK mobile, +44', '+44 7700 900123 left a voicemail about the Kodiaq.'],
  ['Grimsby landline', 'Customer landline is 01472 123456, call after five.'],
  ['+44 (0) landline', 'Number on the enquiry is +44 (0)1472 123456.'],
  ['London landline', 'Called from 020 7946 0000 about finance.'],
  ['National Insurance number', 'He gave his NI as QQ 12 34 56 C for the finance form.'],
  ['postcode, spaced', 'Customer lives at DN31 2PJ and wants a home delivery.'],
  ['postcode, lower case no space', 'postcode for the enquiry is dn312pj'],
  ['postcode, short', 'Moving to LN5 9ZB next month.'],
  ['registration, current format', 'Part-exchange is AB12 CDE, a 2012 Fabia.'],
  ['registration, lower case', 'px reg ab12cde has a dent on the door'],
  ['email', 'Customer email is test.buyer@gmail.com.'],
  ['VIN', 'Chassis number TMBJJ7NE8L0123456 is on the job card.'],
  ['13+ digit ID', 'Reference 9001015800085 on the account.'],
  ['card number', 'Paid the deposit with card 4111 1111 1111 1111.'],
  ['salary in pounds', 'Customer earns £28,000 a year and wants to finance.'],
  ['salary as k', 'Her salary is 35k so she is worried about the monthly.'],
  ['affordability in pounds', "Customer's affordability is £300 a month after his mortgage."],
  ['bare first and surname', 'Peter Jones is not happy with the delivery time.'],
  ['customer is + name', 'The customer is John Smith and he wants a refund.'],
  ['title + surname', 'Mr Smith is asking for a discount on the deal.'],
  ['street address', 'Deliver to 12 Victoria Street, Grimsby.'],
  ['sort code keyword', 'He read out his sort code to the salesperson.'],
  ['date of birth keyword', 'Put his date of birth on the test drive form.'],
]

for (const [name, text] of mustBlock) {
  it(`blocks ${name}`, () => {
    const r = checkForSensitiveData(text)
    expect_true(r.hasIssue, `${name} should be blocked: "${text}"`)
  })
}

// ─── Tests: inputs that MUST be allowed (normal Grimsby sales talk) ──────────

const mustAllow: Array<[string, string]> = [
  ['competitor price', 'Another dealership is offering £1,000 less on the same Octavia.'],
  ['discount request', 'Customer wants £500 off the deal.'],
  ['cash price', 'Cash price is £24,995. Customer thinks it is too high.'],
  ['trade-in scenario', 'A customer says the part-exchange value is too low.'],
  ['Skoda model', 'A customer with a Skoda Kodiaq is unhappy with the service delay.'],
  ['SEAT and CUPRA models', 'Customer is choosing between a Cupra Formentor and a Seat Ateca.'],
  ['Honda and BYD models', 'They test drove a Honda Jazz and a BYD Dolphin yesterday.'],
  ['Transaction Manager', 'Should I take the customer to the Transaction Manager before figures?'],
  ['Auto Trader advert', 'The Auto Trader advert has only one photo on it.'],
  ['Dealer Principal', 'Customer wants to speak to the Dealer Principal about the delay.'],
  ['Market Rasen', 'Customer lives out near Market Rasen and says it is too far to come in.'],
  ['day names', 'Customer said call back next Monday after pay day.'],
  ['BMW 4WD not a postcode', 'Part-exchange is a BMW X3 4WD with high mileage.'],
  ['5dr not a postcode', 'They want the Fabia 1.0 TSI 5dr in grey.'],
  ['0% APR', 'Customer asked if the 0% APR offer is still on the Kamiq.'],
  ['£99 deposit', 'Customer booked a test drive with the £99 refundable deposit.'],
  ['monthly payment talk', 'Customer wants the monthly under £300 on the Karoq.'],
  ['mileage', 'The car has 45,000 miles and full service history.'],
  ['escalation', 'The customer wants to speak to the manager about the delay.'],
  ['objection', 'Customer says the competitor quote is much lower for a similar Octavia.'],
  ['postcode as a topic', 'Customer will not give a postcode on the enquiry, what do I say?'],
]

for (const [name, text] of mustAllow) {
  it(`allows ${name}`, () => {
    const r = checkForSensitiveData(text)
    expect_false(r.hasIssue, `${name} should be allowed: "${text}" — got "${r.message}"`)
  })
}

// ─── Tests: redactText ───────────────────────────────────────────────────────

it('redactText replaces UK mobile', () => {
  const out = redactText('Call 07700 900123 for the customer.')
  expect_false(out.includes('900123'), 'Phone should be redacted')
  expect_true(out.includes('[PHONE NUMBER]'), 'Should contain [PHONE NUMBER]')
})

it('redactText replaces email', () => {
  const out = redactText('Email buyer@example.com about the Octavia.')
  expect_true(out.includes('[EMAIL ADDRESS]'), 'Should contain [EMAIL ADDRESS]')
})

it('redactText replaces UK registration', () => {
  const out = redactText('The part-exchange is AB12 CDE.')
  expect_true(out.includes('[REGISTRATION]'), 'Should contain [REGISTRATION]')
})

it('redactText replaces postcode', () => {
  const out = redactText('Delivery to DN31 2PJ on Friday.')
  expect_true(out.includes('[POSTCODE]'), 'Should contain [POSTCODE]')
})

it('redactText replaces NI number', () => {
  const out = redactText('NI is QQ 12 34 56 C.')
  expect_true(out.includes('[NI NUMBER]'), 'Should contain [NI NUMBER]')
})

// ─── Report ───────────────────────────────────────────────────────────────────

// Allow async tests to settle
setTimeout(() => {
  console.log('\n── Safety Filter Unit Tests ──────────────────────────────')
  let passed = 0
  let failed = 0
  for (const r of results) {
    if (r.passed) {
      console.log(`  ✓ ${r.name}`)
      passed++
    } else {
      console.log(`  ✗ ${r.name}`)
      if (r.error) console.log(`      ${r.error}`)
      failed++
    }
  }
  console.log(`\n  ${passed} passed  ${failed} failed`)
  if (failed > 0) process.exit(1)
}, 200)
