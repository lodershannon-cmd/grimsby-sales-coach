/**
 * Coach knowledge built from the call scripts and the systems list, so the
 * coach and the /scripts and /help pages always say the same thing.
 */

import { CALL_SCRIPTS, type CallScript } from '../content/scripts'
import { HOW_TOS, SYSTEMS } from '../content/systems'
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

export const GRIMSBY_TOOLS_CORPUS: GrimsbyCorpusDocument[] = [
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
