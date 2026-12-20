/**
 * Grimsby Sales Coach — help: which system is used for what, and how-tos.
 * Route: /help
 */

import Link from 'next/link'
import Header from '@/components/Header'
import { HOW_TOS, SYSTEMS } from '@/lib/content/systems'

export const metadata = {
  title: 'Help — Grimsby Sales Coach',
}

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <section className="pt-8 pb-2">
          <h1 className="text-2xl font-bold text-brand-navy">Help</h1>
          <p className="text-sm text-gray-600 mt-2">
            How to do the daily jobs, and which system is used for what. Never type a password or customer details into the coach.
          </p>
        </section>

        <h2 className="text-lg font-bold text-brand-navy mt-6">How to</h2>
        <div className="space-y-2 mt-2">
          {HOW_TOS.map((h) => (
            <details key={h.id} id={h.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <summary className="text-sm font-bold text-gray-900 cursor-pointer">{h.title}</summary>
              <ol className="list-decimal pl-5 space-y-1 text-sm text-gray-700 mt-3">
                {h.steps.map((s) => <li key={s}>{s}</li>)}
              </ol>
            </details>
          ))}
        </div>

        <h2 className="text-lg font-bold text-brand-navy mt-8">Which system for what</h2>
        <div className="space-y-2 mt-2">
          {SYSTEMS.map((sys) => (
            <details key={sys.name} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <summary className="text-sm font-bold text-gray-900 cursor-pointer">
                {sys.name}
                {sys.alsoCalled && <span className="font-normal text-gray-500"> ({sys.alsoCalled})</span>}
              </summary>
              <ul className="list-disc pl-5 space-y-1 text-sm text-gray-700 mt-3">
                {sys.usedFor.map((u) => <li key={u}>{u}</li>)}
              </ul>
              <p className="text-xs text-gray-600 mt-3"><span className="font-semibold">Who:</span> {sys.who}</p>
              <p className="text-xs text-gray-600 mt-1"><span className="font-semibold">Getting access:</span> {sys.access}</p>
              {!sys.confirmed && (
                <p className="text-[11px] text-amber-700 mt-2">Not yet confirmed for Grimsby. Check with your sales manager.</p>
              )}
            </details>
          ))}
        </div>

        <p className="text-xs text-gray-500 mt-6">
          Need a script for a call? <Link href="/scripts" className="text-brand-navy underline">Call scripts</Link>.
        </p>
      </main>
    </div>
  )
}
