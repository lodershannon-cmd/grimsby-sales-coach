/**
 * Grimsby Sales Coach — the Grimsby sales process.
 * Route: /process
 */

import Link from 'next/link'
import Header from '@/components/Header'
import { SALES_PROCESS, SALES_PROCESS_NAME } from '@/lib/content/salesProcess'

export const metadata = {
  title: 'Sales process — Grimsby Sales Coach',
}

export default function ProcessPage() {
  return (
    <div className="min-h-screen bg-brand-cream">
      <Header backHref="/home" backLabel="Home" />
      <main className="max-w-2xl mx-auto px-4 pb-16">
        <section className="pt-8 pb-2">
          <h1 className="text-2xl font-bold text-brand-navy">Processes</h1>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <Link href="/scripts" className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-sm font-semibold text-brand-navy">Call scripts<span className="block text-xs font-normal text-gray-600">K.I.T, renewals, prospecting, after delivery</span></Link>
            <Link href="/help" className="bg-white rounded-xl border border-gray-100 shadow-sm p-3 text-sm font-semibold text-brand-navy">Daily how-tos<span className="block text-xs font-normal text-gray-600">Logging calls, securing a car, opt-outs</span></Link>
          </div>
          <h2 className="text-lg font-bold text-brand-navy mt-6">Sales process</h2>
          <p className="text-sm text-gray-600 mt-1">{SALES_PROCESS_NAME}. Every customer, every time.</p>
        </section>
        <div className="space-y-2 mt-4">
          {SALES_PROCESS.map((st) => (
            <details key={st.id} id={st.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
              <summary className="cursor-pointer">
                <span className="text-base font-bold text-brand-navy">{st.title}</span>
                <span className="block text-xs text-gray-600 mt-1">{st.purpose}</span>
              </summary>
              {st.pending && <p className="text-[11px] text-amber-700 mt-3">{st.pending}</p>}
              <ol className="list-decimal pl-5 space-y-1.5 text-sm text-gray-800 mt-3">
                {st.steps.map((s) => <li key={s}>{s}</li>)}
              </ol>
              {st.say && (
                <div className="mt-3 space-y-2">
                  {st.say.map((l) => (
                    <p key={l} className="text-sm text-gray-900 border-l-4 border-brand-gold pl-3">&ldquo;{l}&rdquo;</p>
                  ))}
                </div>
              )}
              {st.manager && (
                <p className="text-sm text-brand-navy bg-amber-50 border border-amber-200 rounded-xl p-3 mt-3">{st.manager}</p>
              )}
              {st.never && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 mt-3">
                  <p className="text-xs font-bold uppercase text-red-800 mb-1">Never</p>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-gray-800">
                    {st.never.map((n) => <li key={n}>{n}</li>)}
                  </ul>
                </div>
              )}
            </details>
          ))}
        </div>
        <p className="text-xs text-gray-500 mt-6">
          Stuck on a customer? <Link href="/coach" className="text-brand-navy underline">Ask the coach</Link>.
          Phone calls: <Link href="/scripts" className="text-brand-navy underline">Call scripts</Link>.
        </p>
      </main>
    </div>
  )
}
