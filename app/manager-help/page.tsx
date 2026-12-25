/**
 * Grimsby Sales Coach — Ask for manager help
 *
 * A glanceable, floor-speed brief the sales exec reads on the walk over to the
 * sales manager. It does NOT replace going to the manager — on a real floor
 * the sales exec walks over for feedback and help. This makes sure the green sales exec
 * goes, and arrives prepared, so the manager is never caught green about what
 * deal is on the table or what's been promised.
 *
 * Static content — instant, never half-baked, no AI call, no PII stored.
 * Built from Shannon's brief (docs/manager-gate-design.md).
 */

import Link from 'next/link'
import type { Metadata } from 'next'
import { ClipboardCheck, AlertTriangle, ChevronRight } from 'lucide-react'
import Header from '@/components/Header'

export const metadata: Metadata = {
  title: 'Ask for manager help — Grimsby Sales Coach',
}

const CHECKLIST: { label: string; detail: string }[] = [
  {
    label: 'The deal on the table',
    detail: 'Which vehicle, and what you’ve put together.',
  },
  {
    label: 'The pricing',
    detail: 'Our numbers, exactly.',
  },
  {
    label: 'Have you done the full road to the sale?',
    detail: 'Built the value, satisfied the need — not jumped straight to price.',
  },
  {
    label: 'If it’s price against another dealer',
    detail: 'Exactly what they offered (in writing) and what our deal is — bring the comparison.',
  },
  {
    label: 'What you’ve promised the customer',
    detail: 'So your manager isn’t blindsided.',
  },
]

export default function ManagerHelpPage() {
  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <header className="pt-6 pb-4">
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">
            Ask for manager help
          </p>
          <h1 className="text-2xl font-bold text-brand-navy leading-tight mt-1">
            Take this to your manager
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            Buy time professionally. Never bluff. Go to your sales manager
            prepared — so he can step in and help, not sit there working out
            what was promised.
          </p>
        </header>

        {/* The brief */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-brand-navy" />
            <p className="text-sm font-semibold text-brand-navy">
              Have it ready in ten seconds
            </p>
          </div>
          <ol className="divide-y divide-gray-100">
            {CHECKLIST.map((item, i) => (
              <li key={i} className="px-5 py-3.5 flex gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-brand-navy text-white text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-semibold text-gray-900 leading-snug">
                    {item.label}
                  </p>
                  <p className="text-sm text-gray-600 leading-relaxed mt-0.5">
                    {item.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Guardrail */}
        <div className="mt-4 rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3 flex gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800 leading-relaxed">
            Don’t bluff, and don’t promise anything — the price and the deal are
            the manager’s call.
          </p>
        </div>

        {/* No customer data reminder */}
        <p className="mt-4 text-xs text-gray-400 leading-relaxed">
          This is what to have ready to tell your manager — about the deal and
          the numbers, not the customer. Keep customer names, National Insurance numbers, phone
          numbers and finance details out of it.
        </p>

        {/* Secondary action: get the words */}
        <div className="mt-6">
          <Link
            href="/coach?category=unsure_what_to_say"
            className="flex items-center justify-between bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 hover:border-brand-navy/20 hover:shadow-md transition-all"
          >
            <div>
              <p className="text-sm font-semibold text-brand-navy">
                Not sure how to put it to him?
              </p>
              <p className="text-sm text-gray-600 mt-0.5">
                Open the coach for the words to use.
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-brand-navy flex-shrink-0" />
          </Link>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/home"
            className="text-xs text-brand-navy hover:text-brand-navy-dark underline"
          >
            ← Back to home
          </Link>
        </div>
      </main>
    </div>
  )
}
