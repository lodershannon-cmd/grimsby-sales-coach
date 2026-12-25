/**
 * Checks that Grimsby guidance is what the coach retrieves for common
 * Grimsby situations, and that no South African or P&L content leaks in.
 * Run with: npx tsx tests/unit/grimsbyKnowledge.test.ts
 */
import { retrieveKnowledge, buildKnowledgeAddendum } from '../../lib/knowledge'
import { GRIMSBY_CONTEXT } from '../../lib/prompts/grimsbyContext'
import { SYSTEM_PROMPT } from '../../lib/coachPrompt'
import { CALL_SCRIPTS } from '../../lib/content/scripts'
import { SYSTEMS } from '../../lib/content/systems'
import { CAD_CALL_HOURS } from '../../lib/content/settings'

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

console.log('Call scripts and systems')
const idsFor = (q: string) => retrieveKnowledge(q).map((d) => d.id)
check('K.I.T script found', idsFor('how do I open a keep in touch call from the contact diary').includes('grimsby-script-kit'))
check('renewal script found', idsFor('customer finance agreement ends next month, renewal call').includes('grimsby-script-renewal'))
check('prospecting script found', idsFor('ringing an old enquiry who bought elsewhere').includes('grimsby-script-prospecting'))
check('CAD script found', idsFor('contact after delivery call').includes('grimsby-script-cad'))
check('systems list found', idsFor('which system do I use to tag a call, wildix or pinnacle').includes('grimsby-systems'))
check('CAD script uses the CAD setting', CALL_SCRIPTS.find((s) => s.id === 'cad')!.when.includes(String(CAD_CALL_HOURS)))
check('no money or APR figures in any script line (bar the £99 deposit)', CALL_SCRIPTS.every((s) => s.stages.every((st) => st.say.every((l) => !/£\s?(?!99\b)\d|\bAPR\b/.test(l)))))
check('no stored password in the systems list', !/password\s*[:=]/i.test(JSON.stringify(SYSTEMS)))
check('no South African wording in scripts', !/whatsapp|\brand\b|popia|f&i/i.test(JSON.stringify(CALL_SCRIPTS)))

console.log('Shannon rulings, 20 December 2026')
check('CAD call set to 48 hours', CAD_CALL_HOURS === 48)
check('overnight lead rule in context', GRIMSBY_CONTEXT.includes('next working morning, before 10:00'))
check('loss deals need DP or Craig Carter', GRIMSBY_CONTEXT.includes('Craig Carter'))
check('lost sale agreed by sales manager only', GRIMSBY_CONTEXT.includes('only person who can agree a lost sale'))
check('no undecided-rule wording left', !/NOT YET DECIDED/.test(GRIMSBY_CONTEXT))
const leadDocs = retrieveKnowledge('overnight lead came in last night when do I call').map((d) => d.excerpt).join(' ')
check('overnight lead answer retrievable', leadDocs.includes('before 10:00'))

console.log('Sales process (CPR)')
check('trial close stage found', idsFor('how do I trial close after the test drive').includes('grimsby-process-trial-close-offer'))
check('appraisal stage found', idsFor('customer wants a part-exchange appraisal').includes('grimsby-process-part-exchange'))
check('be back stage found', idsFor('customer walked, no sale, be back card').includes('grimsby-process-no-sale'))
check('no 4-square or monthly selling by salesperson', GRIMSBY_CONTEXT.includes('never presents monthly payments'))
check('no out of date FSA wording', !/FSA IDD/.test(JSON.stringify(require('../../lib/content/salesProcess').SALES_PROCESS)))

console.log('Products and training')
check('alloy product found', idsFor('how do I bring up alloy wheel cover').includes('grimsby-product-alloy'))
check('diamondbrite found', idsFor('customer asks if diamondbrite is just a polish').includes('grimsby-product-diamondbrite'))
check('tyre found', idsFor('customer had a puncture last month').includes('grimsby-product-tyre'))
check('GAP product found', idsFor('customer asks what GAP insurance is').includes('grimsby-product-gap'))
const prodMod = require('../../lib/content/products')
const saySide = JSON.stringify(prodMod.PRODUCTS.map((p: any) => ({ say: p.say, a: p.faq.map((f: any) => f.a), howToSell: p.howToSell, benefits: p.benefits })))
check('salesperson words carry no prices or monthly figures', !/£\s?\d|a month|\d\s?%/.test(saySide))
const corpusText = JSON.stringify(require('../../lib/knowledge/grimsbyTools').GRIMSBY_TOOLS_CORPUS.filter((d: any) => d.id.startsWith('grimsby-product')))
check('coach product knowledge carries no prices or rates', !/£\s?\d|\d\s?%\s?apr/i.test(corpusText))
check('guide prices are on the Products page data', JSON.stringify(prodMod.PRODUCTS).includes('£599') && JSON.stringify(prodMod.PRODUCTS).includes('£42.90'))
check('Diamondbrite is the only product in the finance agreement', /only one product is allowed in the finance agreement: Diamondbrite/i.test(prodMod.TM_FINANCE_RULE.join(' ')))
const tr = require('../../lib/content/training').TRAINING
check('every training module has 3 check questions', tr.every((m: { check: unknown[] }) => m.check.length === 3))

if (failed) process.exit(1)
