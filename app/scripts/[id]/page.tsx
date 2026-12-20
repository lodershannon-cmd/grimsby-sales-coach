/**
 * Grimsby Sales Coach — one call script, laid out to read on a phone mid-call.
 * Route: /scripts/[id]
 */

import Link from 'next/link'
import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import { CALL_SCRIPTS, getScript } from '@/lib/content/scripts'

export function generateStaticParams() {
  return CALL_SCRIPTS.map((s) => ({ id: s.id }))
}

export function generateMetadata({ params }: { params: { id: string } }) {
  const s = getScript(params.id)
  return { title: `${s?.title ?? 'Call script'} — Grimsby Sales Coach` }
}

function Box({ title, children, tone = 'white' }: { title: string; children: React.ReactNode; tone?: 'white' | 'gold' | 'red' }) {
  const toneClass =
    tone === 'gold' ? 'bg-amber-50 border-amber-200' : tone === 'red' ? 'bg-red-50 border-red-200' : 'bg-white border-gray-100'
  return (
    <section className={`rounded-2xl border shadow-sm p-4 mt-4 ${toneClass}`}>
      <h2 className="text-sm font-bold uppercase tracking-wide text-brand-navy mb-2">{title}</h2>
      {children}
    </section>
  )
}

export default function ScriptPage({ params }: { params: { id: string } }) {
  const s = getScript(params.id)
  if (!s) notFound()

  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/scripts" backLabel="Call scripts" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <section className="pt-8">
          <h1 className="text-2xl font-bold text-brand-navy">{s.title}</h1>
          <p className="text-sm text-gray-700 mt-2">{s.when}</p>
          <p className="text-sm text-gray-700 mt-2"><span className="font-semibold">Goal:</span> {s.goal}</p>
          <p className="text-xs text-gray-500 mt-2">{s.why}</p>
        </section>

        <Box title="Before you dial">
          <ul className="list-disc pl-5 space-y-1 text-sm text-gray-700">
            {s.before.map((b) => <li key={b}>{b}</li>)}
          </ul>
        </Box>

        {s.stages.map((stage, i) => (
          <Box key={stage.title} title={`${i + 1}. ${stage.title}`}>
            <div className="space-y-2">
              {stage.say.map((line) => (
                <p key={line} className="text-base text-gray-900 leading-relaxed border-l-4 border-brand-gold pl-3">
                  &ldquo;{line}&rdquo;
                </p>
              ))}
            </div>
            {stage.notes && (
              <ul className="list-disc pl-5 space-y-1 text-xs text-gray-600 mt-3">
                {stage.notes.map((n) => <li key={n}>{n}</li>)}
              </ul>
            )}
          </Box>
        ))}

        <Box title="Listen for: these mean there may be a sale" tone="gold">
          <div className="space-y-3">
            {s.listenFor.map((l) => (
              <div key={l.signal}>
                <p className="text-sm font-semibold text-gray-900">{l.signal}</p>
                <p className="text-sm text-gray-700 mt-1">&ldquo;{l.bridge}&rdquo;</p>
              </div>
            ))}
          </div>
        </Box>

        <Box title="If they say…">
          <div className="space-y-2">
            {s.responses.map((r) => (
              <details key={r.ifTheySay} className="rounded-xl border border-gray-200 p-3">
                <summary className="text-sm font-semibold text-gray-900 cursor-pointer">&ldquo;{r.ifTheySay}&rdquo;</summary>
                <p className="text-sm text-gray-800 mt-2">You say: &ldquo;{r.youSay}&rdquo;</p>
                {r.then && <p className="text-xs text-gray-600 mt-2">Then: {r.then}</p>}
              </details>
            ))}
          </div>
        </Box>

        <Box title="No answer">
          <ul className="list-disc pl-5 space-y-1 text-sm text-gray-700">
            {s.noAnswer.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </Box>

        <Box title="Log it">
          <ul className="list-disc pl-5 space-y-1 text-sm text-gray-700">
            {s.log.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </Box>

        <Box title="Never" tone="red">
          <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800">
            {s.never.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </Box>

        <p className="text-xs text-gray-500 mt-6">
          Stuck on this call? <Link href="/coach" className="text-brand-navy underline">Ask the coach</Link>.
          Which system does what? <Link href="/help" className="text-brand-navy underline">Help</Link>.
        </p>
      </main>
    </div>
  )
}
