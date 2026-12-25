/**
 * Coach knowledge built from the call scripts and the systems list, so the
 * coach and the /scripts and /help pages always say the same thing.
 */

import { CALL_SCRIPTS, type CallScript } from '../content/scripts'
import { HOW_TOS, SYSTEMS } from '../content/systems'
import { SALES_PROCESS } from '../content/salesProcess'
import { PRODUCTS, PRODUCTS_INTRO, PRODUCT_RULES, INSURANCE_FAQ } from '../content/products'
import type { GrimsbyCorpusDocument } from './grimsby'

const SCRIPT_KEYWORDS: Record<string, string[]> = {
  kit: ['kit', 'k.i.t', 'keep in touch', 'keep-in-touch', 'contact diary', 'courtesy call', 'existing customer', 'service due', 'mot due', 'referral'],
  renewal: ['renewal', 'renew', 'agreement ends', 'finance ending', 'pcp ending', 'end of agreement', 'balloon', 'final payment', 'equity', 'negative equity', 'hand back', 'motability'],
  prospecting: ['prospect', 'prospecting', 'old enquiry', 'old lead', 'lost sale', 'cold call', 'service customer', 'ring back', 'call back', 're-contact', 'bought elsewhere', 'tps'],
  cad: ['cad', 'contact after delivery', 'after delivery', 'delivery call', 'handover call', 'survey', 'follow up after sale'],
}

function scriptExcerpt(s: CallScript): string {
  const lines = [
    `${s.title.toUpperCase()}: ${s.when} Goal: ${s.goal}`,
    `Key lines: ${s.stages.map((st) => `${st.title}: "${st.say[0]}"`).join(' ')}`,
    `If they say: ${s.responses.map((r) => `"${r.ifTheySay}" → "${r.youSay}"${r.then ? ` (${r.then})` : ''}`).join(' ')}`,
    `Log it: ${s.log.join(' ')}`,
    `Never: ${s.never.join(' ')}`,
    `The full script is on the Call scripts page (/scripts/${s.id}).`,
  ]
  return lines.join('\n')
}

const PROCESS_KEYWORDS: Record<string, string[]> = {
  'online-enquiry': ['online enquiry', 'internet enquiry', 'web lead', 'email enquiry', 'react', 're-act', 'video', 'autotrader lead', 'respond', 'acknowledge'],
  'meet-greet': ['greet', 'meet', 'walk in', 'walk-in', 'needs', 'rapport', 'questions to ask', 'showroom'],
  'part-exchange': ['part-exchange', 'part exchange', 'px', 'appraisal', 'appraise', 'valuation', 'value my car', 'trade'],
  'present-demo': ['walkaround', 'walk around', 'presentation', 'present', 'demo', 'test drive', 'features', 'meet or exceed'],
  'trial-close-offer': ['trial close', 'close', 'closing', 'offer', 'negotiate', 'negotiation', 'objection', 'figures', 'promise', 'deposit', 'order', 'take over', 'commit'],
  'no-sale': ['no sale', 'be back', 'walked', 'did not buy', 'card', 'letter'],
  'handover': ['handover', 'delivery', 'hand over', 'referral'],
}

const PRODUCT_KEYWORDS: Record<string, string[]> = {
  diamondbrite: ['diamondbrite', 'paint protection', 'ceramic', 'paint', 'interior protection', 'seat protection', 'leather', 'polish', 'wax'],
  cosmetic: ['cosmetic', 'smart repair', 'scuff', 'scratch', 'dent', 'chip', 'car park'],
  alloy: ['alloy', 'wheel', 'kerb', 'kerbing', 'kerbed'],
  tyre: ['tyre', 'tyres', 'puncture', 'blowout'],
  gap: ['gap', 'asset protection', 'write off', 'written off', 'stolen', 'write-off'],
  'service-plan': ['service plan', 'servicing', 'edynamix'],
  'used-warranty': ['warranty', 'car care plan', 'extended warranty'],
}

// What goes into the coach's knowledge: features, benefits and the
// salesperson's answers only. Prices, how to pay and the Transaction
// Manager's answers are left out on purpose: the salesperson never quotes
// them, and the output safety check strips any figure the coach writes.
const noMoney = (t: string) => !/£\s?\d|\d\s?%/.test(t)

export const GRIMSBY_TOOLS_CORPUS: GrimsbyCorpusDocument[] = [
  ...PRODUCTS.map((p) => ({
    id: `grimsby-product-${p.id}`,
    title: `Product: ${p.name}`,
    keywords: [...(PRODUCT_KEYWORDS[p.id] ?? [p.id]), 'product', 'products'],
    excerpt: [
      `${p.name.toUpperCase()}: ${p.whatItIs}`,
      p.features.length
        ? `Key features: ${p.features.filter((f) => noMoney(f.text)).map((f) => (f.check ? `${f.text} (standard terms, check with the Transaction Manager before quoting)` : f.text)).join(' ')}`
        : '',
      `Benefits: ${p.benefits.join(' ')}`,
      `Suits: ${p.suits.join(' ')}`,
      `How to sell it: ${p.howToSell.join(' ')}`,
      `Customer questions: ${p.faq.filter((f) => noMoney(f.a)).map((f) => `"${f.q}" → "${f.a}"`).join(' ')}`,
      `Set it up: ${p.setItUp.join(' ')}`,
      `Words to use: ${p.say.map((l) => `"${l}"`).join(' ')}`,
      p.leaveToTm,
      `Pay plan: ${p.countsOnPayPlan}`,
      `Never: ${p.never.join(' ')}`,
      PRODUCTS_INTRO,
      'Prices and how to pay are presented by the Transaction Manager, never by the salesperson. The Products page (/products) has all of them.',
    ].filter(Boolean).join('\n'),
  })),
  {
    id: 'grimsby-product-rules',
    title: 'How every product is sold at Grimsby',
    keywords: ['product', 'products', 'offer', 'optional', 'cancel', 'refund', 'cooling off', 'sell the car', 'buy later', '30 days', 'who provides', 'autotrust', 'car care plan', 'insurance', 'excess', 'no claims'],
    excerpt: [
      'HOW EVERY PRODUCT IS SOLD: ' + PRODUCT_RULES.join(' '),
      'QUESTIONS THAT APPLY TO EVERY INSURANCE PRODUCT: ' + INSURANCE_FAQ.filter((f) => noMoney(f.a)).map((f) => `"${f.q}" → "${f.a}"`).join(' '),
      PRODUCTS_INTRO,
    ].join('\n'),
  },
  ...SALES_PROCESS.map((st) => ({
    id: `grimsby-process-${st.id}`,
    title: `Grimsby sales process: ${st.title}`,
    keywords: PROCESS_KEYWORDS[st.id] ?? [st.id],
    excerpt: [
      `${st.title.toUpperCase()} — ${st.purpose}`,
      st.steps.join(' '),
      st.say ? `Words to use: ${st.say.map((l) => `"${l}"`).join(' ')}` : '',
      st.manager ?? '',
      st.never ? `Never: ${st.never.join(' ')}` : '',
      `The full process is on the Sales process page (/process).`,
    ].filter(Boolean).join('\n'),
  })),
  ...CALL_SCRIPTS.map((s) => ({
    id: `grimsby-script-${s.id}`,
    title: s.title,
    keywords: SCRIPT_KEYWORDS[s.id] ?? [s.id],
    excerpt: scriptExcerpt(s),
  })),
  {
    id: 'grimsby-systems',
    title: 'Which system is used for what',
    keywords: ['system', 'login', 'log in', 'access', 'pinnacle', 'pinewood', 'dealerweb', 'deal manager', 'apex', 'wildix', 'eva', 'velocity', 'stock+', 'cognition', 'modix', 'edynamix', 'car care plan', 'itc portal', 'zoho', 'hub', 'vms', 'apak', 'password', 'where do i'],
    excerpt:
      SYSTEMS.map((s) => `${s.name}: ${s.usedFor.join(' ')} Access: ${s.access}`).join('\n') +
      '\nNever type a password into this coach. The Help page (/help) has the full list.',
  },
  {
    id: 'grimsby-howtos',
    title: 'How to do the daily jobs',
    keywords: ['how do i', 'how to', 'log', 'opt out', 'stop contacting', 'unsubscribe', 'secure', 'reserve', 'deposit', 'new enquiry', 'after the sale', 'delivered'],
    excerpt: HOW_TOS.map((h) => `${h.title}: ${h.steps.join(' ')}`).join('\n'),
  },
]
