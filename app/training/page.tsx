/**
 * Grimsby Sales Coach — training modules for salespeople.
 * Route: /training
 */

import Link from 'next/link'
import Header from '@/components/Header'
import { TRAINING } from '@/lib/content/training'

export const metadata = { title: 'Training — Grimsby Sales Coach' }

export default function TrainingPage() {
  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <section className="pt-8 pb-2">
          <h1 className="text-2xl font-bold text-brand-navy">Training</h1>
          <p className="text-sm text-gray-600 mt-2">
            Eleven short modules. Read the key points, practise with the coach, then test yourself. Tap a question to see the answer.
          </p>
        </section>
        <div className="space-y-2 mt-4">
          {TRAINING.map((m) => (
            <details key={m.id} id={m.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <summary className="cursor-pointer">
                <span className="text-base font-bold text-brand-navy">{m.title}</span>
                <span className="block text-xs text-gray-600 mt-1">{m.why}</span>
              </summary>
              <p className="text-xs font-bold uppercase text-brand-navy mt-3 mb-1">Key points</p>
              <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800">{m.keyPoints.map((k) => <li key={k}>{k}</li>)}</ul>
              <p className="text-xs font-bold uppercase text-brand-navy mt-3 mb-1">Read</p>
              <ul className="space-y-1">
                {m.read.map(([label, href]) => (
                  <li key={href}><Link href={href} className="text-sm text-brand-navy underline">{label}</Link></li>
                ))}
              </ul>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mt-3">
                <p className="text-xs font-bold uppercase text-brand-navy mb-1">Practise</p>
                <p className="text-sm text-gray-800">{m.practise}</p>
                <div className="flex gap-3 mt-2">
                  <Link href="/practice" className="text-xs font-semibold text-brand-navy underline">Practise a reply</Link>
                  <Link href="/coach" className="text-xs font-semibold text-brand-navy underline">Ask the coach</Link>
                </div>
              </div>
              <p className="text-xs font-bold uppercase text-brand-navy mt-3 mb-1">Test yourself</p>
              <div className="space-y-2">
                {m.check.map((c) => (
                  <details key={c.q} className="rounded-xl border border-gray-200 p-3">
                    <summary className="text-sm font-semibold text-gray-900 cursor-pointer">{c.q}</summary>
                    <p className="text-sm text-gray-700 mt-2">{c.a}</p>
                  </details>
                ))}
              </div>
            </details>
          ))}
        </div>
      </main>
    </div>
  )
}
