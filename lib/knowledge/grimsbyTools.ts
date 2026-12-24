/**
 * Coach knowledge built from the call scripts and the systems list, so the
 * coach and the /scripts and /help pages always say the same thing.
 */

import { CALL_SCRIPTS, type CallScript } from '../content/scripts'
import { HOW_TOS, SYSTEMS } from '../content/systems'
import { SALES_PROCESS } from '../content/salesProcess'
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

export const GRIMSBY_TOOLS_CORPUS: GrimsbyCorpusDocument[] = [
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
