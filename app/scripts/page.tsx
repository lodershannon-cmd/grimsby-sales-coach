/**
 * Grimsby Sales Coach — call scripts list.
 * Route: /scripts
 */

import Link from 'next/link'
import Header from '@/components/Header'
import { CALL_SCRIPTS } from '@/lib/content/scripts'

export const metadata = {
  title: 'Call scripts — Grimsby Sales Coach',
}

export default function ScriptsPage() {
  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <section className="pt-8 pb-4">
          <h1 className="text-2xl font-bold text-brand-navy">Call scripts</h1>
          <p className="text-sm text-gray-600 mt-2">
            Words to use, what to listen for, what to say when the customer pushes back, and how to log it.
            Fill in the [square brackets] on the call. Never type customer details into the coach.
          </p>
        </section>
        <div className="space-y-3">
          {CALL_SCRIPTS.map((s) => (
            <Link
              key={s.id}
              href={`/scripts/${s.id}`}
              className="block bg-white rounded-2xl border border-gray-100 shadow-sm p-4 hover:shadow-md hover:border-brand-navy/20 transition-all"
            >
              <h2 className="text-base font-bold text-brand-navy">{s.title}</h2>
              <p className="text-sm text-gray-600 mt-1">{s.when}</p>
              <p className="text-xs text-gray-500 mt-2">
                <span className="font-semibold">Goal:</span> {s.goal}
              </p>
            </Link>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-6">
          Need help with a call that doesn&apos;t fit a script?{' '}
          <Link href="/coach" className="text-brand-navy underline">Ask the coach</Link>.
        </p>
      </main>
    </div>
  )
}
