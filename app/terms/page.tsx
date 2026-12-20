import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Using the coach — Grimsby Sales Coach',
  description: 'How to use the Grimsby Sales Coach.',
  robots: 'noindex, nofollow',
}

/**
 * DRAFT for D. M. Keith group sign-off before any staff use.
 */
export default function TermsPage() {
  return (
    <div className="min-h-screen bg-brand-cream">
      <main className="max-w-2xl mx-auto px-4 py-12">
        <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-1">Draft — awaiting group sign-off</p>
        <h1 className="text-2xl font-bold text-brand-navy mb-6">Using the Grimsby Sales Coach</h1>
        <div className="space-y-5 text-sm text-gray-700 leading-relaxed">
          <p>The coach gives guidance. It is not a manager, and it does not replace D. M. Keith policy, your sales manager, your Transaction Manager or the Dealer Principal.</p>
          <p>It cannot approve a price, a discount, a part-exchange figure, a loss, a finance outcome, product cover, a delivery date, a refund or a rejection. Those decisions stay with management.</p>
          <p>Where the coach and a D. M. Keith policy disagree, the policy wins. Tell your sales manager so the coach can be corrected.</p>
          <p>Never type customer details into the coach.</p>
        </div>
        <div className="mt-10">
          <Link href="/home" className="text-xs text-brand-navy underline">Back to the coach</Link>
        </div>
      </main>
    </div>
  )
}
